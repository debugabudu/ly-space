---
title: "HydraLab"
date: 2025-05-30
visibility: private
summary: "HydraLab"
slug: hydralab
draft: false
---

# 项目架构

## 架构图

![HydraLab 架构图](assets/hydralab-architecture.png)

## 技术栈

*   后端：SpringBoot、JPA/Hibernate、Spring Security+OAuth2、WebSocket
*   前端：React
*   存储/中间件/监控：Prometheus+Grafana、MySQL、MinIO、Redis
*   测试框架：Appinum、XCTest

## 模块划分

*   **center**：Spring Boot 中心服务，REST、Web 门户、与 Agent 的 WebSocket 服务、任务与数据持久化。
*   **agent**：驻留于挂测机上的执行器，WebSocket 客户端、设备发现、各 Runner 实现。
*   **common**：跨中心与代理的实体、工具、文件存储抽象、设备管理公共逻辑（体积与职责上这是**事实上的共享内核**）。
*   **sdk**：供测试侧使用的轻量 API（如性能检测、Appium 线程参数等），与「服务器」解耦。
*   **gradle\_plugin**：`requestHydraLabTest` 等任务，把应用仓与 Center API 串起来。
*   **taps\_to\_cases\:runner**：T2C（Taps to Cases）相关，与 `T2C_JSON` Runner 配合（`TestRunnerConfig` 注册 `T2CRunner`）。

## 外部依赖

*   MySQL：用户数据、团队数据、任务数据、设备数据
*   MinIO：测试文件、日志、视频、测试报告存储
*   Redis：会话缓存、权限缓存、设备状态缓存
*   Prometheus：监控服务
*   Android SDK：Android应用测试支持
*   Appium：跨平台移动应用测试

# 业务流程图

## 整体数据流图

![整体数据流](assets/hydralab-overall-dataflow.png)

## 测试任务执行

### 模型交互

![测试任务模型交互](assets/hydralab-test-task-model.png)

### 时序图

![测试任务时序图](assets/hydralab-test-task-sequence.png)

### 数据流图

![测试任务数据流](assets/hydralab-test-task-dataflow.png)

## 设备管理

### 模型交互

![设备管理模型交互](assets/hydralab-device-mgmt-model.png)

### 时序图

![设备管理时序图](assets/hydralab-device-mgmt-sequence.png)

### 数据流图

![设备管理数据流](assets/hydralab-device-mgmt-dataflow.png)

## 用户权限管理

### 时序图

![用户权限时序图](assets/hydralab-auth-sequence.png)

### 数据流图

![用户权限数据流](assets/hydralab-auth-dataflow.png)

## 文件管理

### 时序图

![文件管理时序图](assets/hydralab-file-mgmt-sequence.png)

### 数据流图

![文件管理数据流](assets/hydralab-file-mgmt-dataflow.png)

## 任务队列管理

### 时序图

![任务队列时序图](assets/hydralab-task-queue-sequence.png)

## WebSocket实时通信

### 时序图

![WebSocket 通信时序图](assets/hydralab-websocket-sequence.png)

## 设备异常处理

### 时序图

![设备异常处理时序图](assets/hydralab-device-exception-sequence.png)

# 实现细节

```mermaid
flowchart TB
  subgraph users [使用者]
    UI[React Portal]
    CI[Gradle Plugin / REST API 客户端]
  end

  subgraph center [center 服务]
    REST[Spring MVC REST]
    SEC[Security + Interceptor]
    DM[DeviceAgentManagementService 会话与设备域]
    WSS["@ServerEndpoint /agent/connect"]
    DB[("JPA: SQLite 等")]
    FS[StorageServiceClientProxy]
  end

  subgraph agent [agent 进程]
    WSC[AgentWebSocketClient]
    WSVC[AgentWebSocketClientService]
    ENG[TestTaskEngineService]
    MGR[TestRunnerManager]
    RUN[各 TestRunEngine 实现]
    DEV[DeviceControlService / 驱动层]
  end

  UI --> REST
  CI --> REST
  REST --> DM
  DM <--> WSS
  WSS <-->|二进制序列化 Message| WSC
  WSC --> WSVC
  WSVC --> ENG
  ENG --> MGR --> RUN
  RUN --> DEV
  REST --> DB
  DM --> FS
  ENG --> FS
```

## 设备状态监控

1.  启动Agent，根据配置启动Android/iOS驱动，并且注册到DeviceDriverManager；同时注册设备状态监听器。
2.  Agent和Center通过WebSocket通道交互设备状态和任务

    1.  通过序列化后的message对象进行传递（包含消息类型和请求体-设备状态、任务、心跳等等）
    2.  center侧做任务状态更新（更新设备状态、触发队列的下一项任务、测试结果等的处理）
    3.  agent接收到任务消息后解析为本地task，交给taskEngine执行（选设备、执行任务），返回任务状态；等所有设备跑完，通过Agent回调接口上报任务完成状态，center将结果入库并释放设备
    4.  常见消息：agent上报设备上线/下线/异常状态；center向agent下发任务；agent向center回报任务状态；agent向center发送心跳
3.  Agent通过设备驱动模块发现、维护和操作设备，执行测试时，驱动模块负责准备环境（日志/录屏/权限）、拉起Appium Driver、运行用例、采集产出。

    1.  安卓通过adb监听设备插拔状态并回调监听器，准备录屏工具；通过adb shell命令执行点击/滑动/安装app/重启等操作；通过

        ADBScreenRecorder进行录屏，通过ADBLogcatCollector采集日志。
    2.  ios通过tidevice watch监听设备（tidevice list将最新的设备集合与已有设备集合做差分）插拔状态并回调监听器，通过tidevice拉起ios端WDA，通过appium设置XCUITest能力并复用IOSDriver

心跳机制：

1.  center每隔10秒向所有已连接的agent发送心跳
2.  agent接收到心跳请求后刷新监控告警信息，主动上报设备列表快照

## 测试执行逻辑

1.  创建UI自动化任务（权限校验、文件集/安装包绑定、加入待执行队列/立即执行），执行队列每隔3分钟尝试下发任务
2.  center向agent发送测试任务，同上。
3.  设备驱动拉起Appium Driver开始录屏、抓取系统/应用日志、执行自动化（UIAutomator/XCUITest）、收集测试产出目录并打包上传。
4.  单设备执行完会将结果目录的文件全部打包上传，全部设备执行完agent会上报任务状态，center保存任务和附件的关联关系

