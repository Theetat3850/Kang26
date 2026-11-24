### Before Start ###
devs ALL=(ALL) NOPASSWD:ALL

sudo apt install -y ca-certificates curl git

sudo install -m 0755 /etc/apt/keyrings

sudo curl -fsSL http://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc

sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/source.list.d/docker.source <<EOF
Types: deb
URIs: http://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update


### Install Docker ###
sudo apt install -y docker-ce \
                    docker-ce-cli \
                    containerd.io \
                    docker-buildx-plugin \
                    docker-compose-plugin

sudo systemctl enable --now docker

sudo vim /etc/docker/daemon.json
{
 "insecure-registries": [
  "192.168.200.200:5000"
 ]
}


### Install Registry ###
sudo mkdir -p /opt/registry/data

sudo docker run -d \
                --name registry \
                --restart=always \
                -p 5000:5000 \
                -v /opt/registry/data:/var/lib/registry \
                registry:3


### Install Portainer[main] ###
sudo docker volume create portainer_data

sudo docker run -d \
                --name portainer \
                --restart=always \
                -p 9443:9443 \
                -v /var/run/docker.sock:/var/run/docker.sock \
                -v portainer_data:/data \
                portainer/portainer-ce:lts \
                --no-setup-token


### Install Portainer_Agent ###
sudo docker run -d \
                --name portainer_agent \
                --restart=always \
                -p 9001:9001 \
                -v /var/run/docker.sock:/var/run/docker.sock \
                -v /var/lib/docker/volumes:/var/lib/docker/volumes \
                -v /:/host \
                portainer/agent:lts


### Gitlab Directory Setup ###
sudo mkdir -p /opt/gitlab/{config,data,logs}
sudo mkdir -p /opt/gitlab-runner/config
sudo chmod -R 755 /opt/gitlab-runner
sudo mkdir -p /opt/emqx/data
sudo chown -R 1000:1000 /opt/emqx
sudo mkdir -p /opt/iot/{emqx,node-red}
sudo mkdir -p /opt/node-red/data
sudo chown -R 1000:1000 /opt/node-red/data

### Gitlab Install ###
sudo docker pull gitlab/gitlab-ce:latest

sudo docker run -d \
                --hostname 192.168.200.200 \
                --publish 80:80 \
                --publish 443:443 \
                --publish 2222:22 \
                --name gitlab \
                --restart always \
                --volume /opt/gitlab/config:/etc/gitlab \
                --volume /opt/gitlab/logs:/var/log/gitlab \
                --volume /opt/gitlab/data:/var/opt/gitlab \
                --env GITLAB_OMNIBUS_CONFIG="external_url 'http://192.168.200.200'; gitlab_rails['gitlab_shell_ssh_port'] = 2222" \
                --shm-size 256m \
                gitlab/gitlab-ce:latest

docker exec -it gitlab gitlab-rake "gitlab:password:reset[root]"


### Install Gitlab-Runner ###
sudo docker volume create gitlab_runner_config

docker pull gitlab/gitlab-runner:v19.5.3

sudo docker run -d \
                --name gitlab-runner \
                --restart=always \
                -v /opt/gitlab-runner/config:/etc/gitlab-runner \
                -v /var/run/docker.sock:/var/run/docker.sock \
                gitlab/gitlab-runner:v19.5.3

sudo docker exec -it gitlab-runner gitlab-runner register
[http://192.168.200.200, main-docker-runner, docker, alpine:3.22]

sudo vim /opt/gitlab-runner/config.toml
                [volumes = "/cache", "/var/run/docker.sock:/var/run/docker.sock"]
                privileged = false

sudo docker restart gitlab-runner

ssh-keyscan -H 192.168.200.201
ssh-keyscan -H 192.168.200.202

ssh-keygen -t ed25519 -C "gitlab-deploy" -f /opt/gitlab-runner/deploy_key -N ""

sudo cat /opt/gitlab-runner/deploy_key.pub

sudo chmod 700 /home/deploy/.ssh

sudo echo "key" > authorized_keys

sudo chmod 600 /home/deploy/.ssh/authorized_keys

sudo ssh -i /opt/gitlab-runner/deploy_key deploy@192.168.200.201

sudo base64 -w 0 /opt/gitlab-runner/deploy_key


### push code ###


sudo mkdir -p /opt/it-rapair

sudo chown -R devs:devs /opt/it-repair

sudo openssl rand -hex 32

sudo docker images | grep it-repair

vim /opt/it-repair/.env
REGISTRY=192.168.200.200:5000

IOT_API_KEY=
JWT_SECRET=

BACKEND_TAG=
FRONTEND_TAG=

DB_NAME=it_repair
DB_USER=it_repair_app
DB_PASSWORD=1234
DB_ROOT_PASSWORD=1234

CLIENT_ORIGIN=http://192.168.200.201:5173

sudo chmod 600 /opt/it-repair/.env

sudo docker compose -f compose.deploy.yml config

sudo docker compose -f compose.deploy.yml pull

sudo docker compose -f compose.deploy.yml up -d

sudo usermod -aG docker devs

sudo docker compose -p it-repair -f compose.deploy.yml down -v

sudo docker exec -i it-repair-production-db-1 mariadb -u root -p -D it_repair -e "UPDATE users SET role='admin' WHERE username='admin';"

sudo chown -R 1000:1000 /opt/emqx

sudo docker pull emqx/emqx:latest

sudo docker run -d \
                --name emqx \
                --hostname emqx.local \
                --restart unless-stopped \
                -e EMQX_NODE_NAME=emqx@emqx.local \
                -p 1883:1883 \
                -p 8083:8083 \
                -p 18083:18083 \
                -v /opt/emqx/data:/opt/emqx/data \
                -v /opt/emqx/log:/opt/emqx/log \
                emqx/emqx:latest

sudo docker run -d \
                --name node-red \
                --restart unless-stopped \
                -p 1880:1880 \
                -e IOT_API_KEY='YOUR_GENERATED_KEY' \
                -v /opt/node-red/data:/data \
                nodered/node-red:latest


### Node-Red Function Code ###
const data = msg.payload;

// Validate required fields
if (
    !data.device_id ||
    typeof data.device_id !== "string" ||
    data.device_id.length > 100 ||
    data.sensor !== "BMP280" ||
    typeof data.temperature !== "number" ||
    typeof data.pressure !== "number" ||
    typeof data.altitude !== "number" ||
    typeof data.wifi_rssi !== "number"
) {
    node.error("Invalid sensor payload", msg);
    return null;
}

// Prepare API payload
msg.headers = {
    "Content-Type": "application/json",
    "X-IOT-API-KEY": env.get("IOT_API_KEY")
};

// Match Backend API
msg.payload = {
    device_id: data.device_id,
    sensor: data.sensor,
    temperature: data.temperature,
    pressure: data.pressure,
    altitude: data.altitude,
    wifi_rssi: data.wifi_rssi
};

return msg;

http://192.168.200.202:3000/api/iot/telemetry

sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 1880/tcp
sudo ufw allow 1883/tcp
sudo ufw allow 2222/tcp
sudo ufw allow 3000/tcp
sudo ufw allow 3306/tcp
sudo ufw allow 5000/tcp
sudo ufw allow 5173/tcp
sudo ufw allow 8000/tcp
sudo ufw allow 8080/tcp
sudo ufw allow 8083/tcp
sudo ufw allow 9001/tcp
sudo ufw allow 9090/tcp
sudo ufw allow 9443/tcp
sudo ufw allow 18083/tcp

sudo ufw default deny incoming
sudo ufw default allow outgoing

sudo ufw enable




export BACKEND_TAG=d7d2309903b67f14e0bc5ee22766d63eda8279cf
export FRONTEND_TAG=d7d2309903b67f14e0bc5ee22766d63eda8279cf-prod