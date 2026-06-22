# 社区食堂 · 剩餐打包领取系统

前后端分离的社区食堂剩餐打包领取登记系统，Docker Compose 一条命令启动。

## 快速启动

```bash
docker compose up --build -d
```

启动后访问：
- 居民领取页：http://localhost:8080/
- 食堂管理页：http://localhost:8080/admin
- 当日汇总页：http://localhost:8080/summary

停止服务：

```bash
docker compose down
```

数据持久化通过 Docker Volume `canteen-data` 实现，删除容器不丢失数据。

## 功能说明

### 居民
- 查看当日菜单、可领取时段与剩余份数
- 提交领取登记（姓名、手机号后四位、份数 1 或 2）

### 食堂员工
- 维护当日菜单与可打包份数
- 查看登记列表，确认领取并扣减库存

### 服务端校验规则
1. 同一手机号后四位在同一运营日仅可登记一次
2. 登记份数不得超过当前剩余份数
3. 仅在领取时段（11:30-13:00、17:00-18:30）内可登记
4. 当日结束（18:30）后数据只读，禁止登记、确认领取和修改菜单

## 验收标准

### 1. 超库存拒绝
设置当日可打包份数为 3，第一次登记 2 份，第二次再登记 2 份（使用不同手机号后四位），第二次应返回「剩余份数不足，当前剩余 1 份」。

### 2. 重复登记拒绝
同一手机号后四位在同一日提交两次登记，第二次应返回「同一手机号后四位当日仅可登记一次」。

### 3. 时段外拒绝
在 11:30-13:00 和 17:00-18:30 之外的时段提交登记，应返回「当前不在可领取时段内（11:30-13:00 / 17:00-18:30）」。

### 4. 当日结束后只读
在 18:30 之后提交登记、确认领取或修改菜单，应返回「当日运营已结束，数据只读」。

## 技术栈

- 后端：Node.js + Express + sql.js
- 前端：Vue 3 + Vite + Vue Router
- 部署：Docker Compose + Nginx + SQLite 持久化存储

## 项目结构

```
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.js
        ├── App.vue
        ├── api.js
        └── views/
            ├── ResidentPage.vue
            ├── AdminPage.vue
            └── SummaryPage.vue
```
