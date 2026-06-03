---
title: "sturnus"
date: 2025-05-27
visibility: private
summary: "sturnus"
slug: sturnus
draft: false
---

# 项目架构

## 架构图

![Sturnus 架构图](assets/sturnus-architecture.png)

### 模块划分

*   **register**: Eureka Server 注册中心。
*   **config**: Spring Cloud Config Server，集中配置管理。
*   **gateway**: Zuul 网关，请求路由与超时控制。
*   **project**: 核心资产管理（Project/UseCase/Script/Variable/Scene）-增删改查、JSON导入导出、字段校验，MongoDB 存储。
*   **coordinator**: 场景、任务调度服务，资源协调（worker资源管理，QPS分配，负载均衡策略），执行控制（前后置用例，动态扩缩容），使用Quartz 进行任务调度，基于 MySQL 存储元数据。
*   **worker**: 执行节点，虚拟用户管理、消费变量数据、执行用例、通过 Kafka 上报结果。
*   **collector**: 结果采集与汇总（kafka消息消费，数据聚合），写入 InfluxDB 与 MongoDB，对外提供查询接口。
*   **provider**: 文件/代码/数据提供与加载（分片上传、CSV->Redis）。
*   **guardian**：监控告警
*   **common**: 通用 DTO、工具、模型与枚举。
*   **protocol**: 协议栈（web/java/base 子模块），封装请求/响应与配置实体。
*   **feather**: 前端应用（React）。

### 技术栈

*   **后端**: Spring Boot、Spring MVC、Spring Data MongoDB、Spring Data JPA、Quartz、Spring Cloud Netflix（Eureka、Zuul、Config）、Spring Cloud Stream（Kafka）
*   **存储/中间件**: MongoDB、MySQL（Quartz 元数据）、Redis、Kafka、InfluxDB、Elasticsearch、Logstash
*   **前端**: React

### 外部依赖

*   **Eureka（register）**: 服务注册与发现、健康检查。
*   **Spring Cloud Config（config）**: 配置集中化，Git 存储，动态刷新，环境隔离。
*   **Zuul（gateway）**: API 网关与路由，集成Ribbon实现负载均衡，集成Hystrix实现熔断和降级。
*   **MongoDB**: 资产、详细结果、测试报告存储（`project`、`collector`、`provider`）。
*   **MySQL**: Quartz 元数据（`coordinator`）。
*   **Redis**: 变量数据缓存与队列（`worker`、`provider`、`collector`、`project`）。
*   **Kafka**: 执行结果消息流（`worker` 生产，`collector` 与 `coordinator` 消费/生产）。
*   **InfluxDB**: 性能指标、时序数据存储（`collector`）。
*   **Elasticsearch、Logstash**：日志与搜索整合，错误追踪。

## 领域模型

*   **Project**: 顶层项目类，业务上就是为了区分不同项目。
*   **Variable**：变量类，支持csv/上下文关联/文本、时间、随机数、循环数，支持设置取值范围和不同作用域（单用户LOCAL/全部用户GROUP/全局GLOBAL）。
*   **Script**：包含协议配置、变量引用、消息模板，一个脚本可以含多个脚本项（即请求），可调试
*   **UseCase**: 用例可以由前置脚本、执行脚本、后置脚本组成，三类均可包含多个脚本。
*   **Scene/SceneItem**: 场景为用例编排单位，可以由前置场景、执行场景、后置场景组成，三类均可包含多个场景项（即用例），还包括执行时长/次数、定时任务、稳定/非稳定QPS、启动和停止策略（前x秒启动到x人）、指定执行worker。
*   **Record/PlayedScene/PlayedSceneItem/UsedGroup**: 调度与执行产生的运行态实体，承载回放状态、用例快照、分组与指标断言。
*   **FileMeta/FileChunk**: Provider 模块中用于管理分片上传与文件元数据。

![领域模型](assets/sturnus-domain-model.png)

## 核心业务流程图

### 场景启动

![场景启动流程](assets/sturnus-scene-start-flow.png)

### 动态增减QPS

![动态增减 QPS 流程](assets/sturnus-dynamic-qps-flow.png)

# 实现细节

## 单脚本调试执行

1.  构建SingleData数据（主要是将脚本转换为case对象，并且处理脚本和变量的映射关系，有两个关键点：1.关联变量有相互依赖关系，及变量-依赖的脚本id&脚本-关联的变量id；2.提取csv变量用于后续的数据加载）-- ScriptService.java\:getSingleDataByScript()
2.  处理脚本项（请求）间的依赖关系（主要是处理关联变量，根据关联变量递归找到上级依赖的脚本，按执行顺序把上级依赖脚本加入setup的case中，期间要注意处理两种情况：1.依赖自己的关联变量；2.循环依赖）-- ScriptService.java\:createCaseSetup()
3.  远程调用worker服务执行请求（worker服务需要先将singleData对象封装成sceneItem，通知provider服务将csv变量从mongo加载到redis）-- VUserService.java\:startSingleUser()
4.  worker启动SingleUser虚拟用户（处理不同作用域的变量映射，执行前中后逻辑，前中后都发送ScriptDetailResult到kafka） -- SingleUser.java
5.  执行具体的脚本逻辑（清理本地的关联变量->生成下一次的变量对->遍历每个脚本->遍历脚本中的每个脚本项->复制请求内容并替换变量->发送请求、获取响应、执行断言【包含、json、正则表达式】->存储新的关联变量->每个脚本项的请求结果加到map）--  VUserUtils.java\:playScripts()
6.  collector从kafka异步接收详细结果数据
7.  详细结果接收（非场景执行，无需聚合，将详细结果保存在redis，key为recordId\:detail，当接收到record的最后一个结果时出发通知机制-每个脚本项都会有结果；如果redis结果没接收全，等待最多5s，设置redis键过期时间10min）
8.  前端调用接口轮询执行结果（从redis查询recordId\:detail的结果，判断数量是否达到预期，将结果反序列化为前端可读的格式-仅提取action阶段的结果即可）

### 变量加载与使用（场景执行的使用也类似）

#### 启动前（VUserService.startSingleUser → SingleUser 构造）

*   CSV 变量加载（GLOBAL）
    *   提取 List\<CsvVariable>，为每个变量生成 Redis 前缀键：recordId + variableId + scope。
    *   调用 providerService.loadPartData(fileKey -> redisKey) 异步加载 CSV 分片数据到 Redis。
*   变量反序列化与作用域装配
    *   SingleUser 构造中反序列化：
        *   用户组变量映射：variableData → Map\<String, List\<IVariable>>
        *   关联变量映射：associatedData → Map\<String, Map\<Integer, Set\<AssociateVariable>>>，并为每个 AssociateVariable 调用 AllGroups.setVariableDataPool（仅 GLOBAL设置数据池）
    *   将“用户组变量”转换为“单用户变量集”：VUserUtils.copyVariablesMap
        *   LOCAL/GLOBAL: 深拷贝 variable.copy()，以隔离用户实例
        *   GROUP: 浅拷贝（共享对象）
        *   CSV 变量特别规则：如果 scope 是 LOCAL/GROUP，会强制设为 GLOBAL（csvVariable.setScope(GLOBAL)）
        *   GROUP 作用域的 AssociateVariable 会初始化组内初值 initGroupFirstValue()
*   数据池准备
    *   在 setup 阶段开始前，调用 AllGroups.startDataPools(recordId) 启动 GLOBAL的数据池，确保变量可取值。

#### 启动后（setup/action/teardown 执行期间）

*   变量生成与替换
    *   每个阶段执行前，先用 VariableUtils.generateVariablesPair(variables) 生成“变量对”：
        *   对每个变量调用 v.next() 生成值
            *   LOCAL/GROUP：由本地自增（或本地/组内缓存结果）产生；IterationVariable 使用本地自增 index
            *   GLOBAL：从数据池 dataPool.get() 取值（CSV/迭代/关联变量均可）
        *   支持多值变量生成 \${name#i} 序号变量
    *   脚本项执行时，将输入中的 \${var} 替换为实际的值后 input.send(protocol) 发送请求
*   关联变量（AssociateVariable）
    *   执行前清理 LOCAL 作用域的“上文值”，防止上次回放残留：clearCurrentLocalAssociate
    *   脚本项输出后：
        *   使用 getAssociatedResult(output) 更新关联变量的值
        *   addAboveResult(aboveResult) 存入对应作用域的数据结构：
            *   LOCAL：存到当前用户的 aboveResult
            *   GROUP：入队到组队列
            *   GLOBAL：写入数据池（Redis）供其他用户或后续步骤消费
*   CSV 变量（CsvVariable）
    *   在启动前已加载到 Redis（GLOBAL），执行时从数据池 dataPool.get() 读取当前行（或切片）
    *   若输入引用到 CSV 变量，在 generateVariablesPair 阶段会调用其 next() 从数据池取值
    *   特别：LOCAL/GROUP 被强制转为 GLOBAL，以保证从数据池统一取值
*   其他变量（Time/Random/Text/Iteration）
    *   Text：固定值，scope() LOCAL，仅本地替换
    *   Random：LOCAL，运行时随机生成
    *   Time：根据 format 与 interval 生成，scope 可为任意，GLOBAL 取决于是否有 dataPool
    *   Iteration：LOCAL/GROUP 自增；GLOBAL 通过数据池的序列分配（VariableUtils.generateSequence）

#### 不同作用域变量的加载与使用

*   LOCAL（本地变量-针对单用户）
    *   加载：不依赖数据池；构造期复制对象；关联变量的“上文值”在每次执行前清理
    *   使用：next() 在内存中生成/读取（如本地 index、自身缓存 aboveResult）
    *   关联变量：值写入当前用户的本地字段；本段使用会被立即覆盖到 variablesPair
*   GROUP（用户组内共享变量）
    *   加载：构造期浅拷贝共享；AssociateVariable.initGroupFirstValue() 初始化组队列
    *   使用：next() 从组共享队列取（关联变量）、或本地自增（如迭代）
    *   关联变量：值入队到组队列
*   GLOBAL（全局变量）
    *   加载：构造/拷贝时绑定数据池；启动前 CSV 异步加载到 Redis；setup 前启动数据池
    *   使用：next() 从数据池取值（CSV/迭代/关联变量）；可多用户共享
    *   关联变量：值写入数据池；若本段引用，且之前未取到值则覆盖 variablesPair

## 场景执行

> 时间戳数据（某个时间的结果数据/用户组状态）都在worker服务产生，不会因为worker和collector时钟不同步出现误差

1.  start接口启动场景（手动启动，或者通过Quartz定时任务触发）

    1.  场景状态、相关服务状态检查，创建record记录，状态为preparing，持久化
    2.  为前置用例创建PlayedSceneItem记录，发送到worker（/VUserGroup/PrePostStart）执行（后置执行也一样）
2.  资源分配和QPS优化（ReplayService、QpsUtils）

    1.  为每个sceneItem选择worker组（sceneItem可以指定，未指定就使用default），查询worker组的剩余QPS容量（配置的worker qps减去预估的QPS总和）
    2.  预估场景项的QPS（稳定QPS-直接使用场景配置；非稳定QPS-基于配置的用户数/步长+10ms计算，不是很准确）
    3.  为每个sceneItem分配QPS（稳定QPS-优先选择剩余QPS最多的worker，尽量将用户放到同一个worker上，减少跨worker通信开销；非稳定QPS-将用户均摊到多个可用的worker上，余数随机分配）
3.  压测场景初始化（异步执行、GroupInitializer）

    1.  将record状态改为init，记录开始时间，通知并等待provider将csv变量从mongo加载到redis；保存playedScene和playedSceneItem
    2.  创建动态调整任务（场景项的AdjustCount数组包含每次调整的时间点和用户数，为它们创建Quartz定时任务）
    3.  持久化所有的用户组（UserGroup，主要包含执行的场景项、地址、分配的qps、用户数等）信息，即资源分配策略；向GroupData的各个worker发送初始化指令
4.  work端执行（每一步都有单独的线程执行、GroupStarter）

    1.  用户组初始化（创建用户组VUserGroup-设置预估的QPS和用户数，稳定QPS场景下创建Guava的RateLimiter（初始速率设置为0.001），逐个创建VUser实例并添加到VUserGroup，等最后一个实例创建完成后启动变量数据池）
    2.  用户组启动（稳定QPS场景下，根据目标QPS、用户数、启动间隔计算启动速率-即每次启动几个用户、间隔多长时间，按照速率启动VUser线程，并动态增加RateLimiter的速率-跟启动速率相同），停止策略类似，做反向操作
    3.  虚拟用户执行（前后置使用SingleUser，跟之前的单脚本调试流程差不多，只执行一次，不参与QPS控制；压测逻辑执行使用VUser，setup阶段增加在线用户计数；稳定QPS场景通过RateLimiter控制执行频率，非稳定QPS场景通过原本的配置项控制执行间隔，支持随机步长，实际执行与之前的单脚本调试一致，按次数循环场景等达到指定循环次数后自动停止，按时间循环场景等外部触发停止；teardown阶段增加用户完成计数），每次执行添加ScriptsResult到kafka发送队列（异步发送，包括recordId、时间戳，每个脚本的延迟和结果）
5.  worker执行过程中，VUserGroup状态更新，AllGroups会收集各个用户组的状态（总、初始化、在线，已完成），coordinator会通过Quartz定时任务聚合各个worker的结果，发送到kafka；另外AllGroups会每秒从数据池拉取一次变量数据。
6.  collector接收并处理结果
    1.  异步接收kafka结果-ScriptResult和VUserResult，按时间戳聚合到RecordResult（某个时间点下的响应状态、成功数、失败数、脚本结果、用户状态），整体还会放到一个recordid和时间戳为key的map中
    2.  将RecordResult结果缓存到redis中-按时间戳（秒）合并、启用redis事务保证原子性、失败重试机制
    3.  间隔500ms左右进行一次数据持久化，将redis中超过一定时间的时序数据持久化到influxdb，汇总RecordTotal（最近更新的时间戳、脚本的响应状态数、成功失败数、延迟）数据刷新到mongodb）
7.  基于时序数据进行聚合和计算，产出报告（新的数据合并到map中，最后转换成易于前端展示的map数据）

### 数据池

*   AbstractDataPool数据池设计：初始化阶段根据预估QPS计算初始的拉取规模，前100次之更新实时数据，不进行调整，之后每10次计算一次取数规模，根据实际的取数速度调整拉取规模。
*   CSV变量数据池：主要是支持随机化取值，以及超出CSV边界时通过取模运算进行循环使用

### 压测过程中调整用户数

**减少用户**

1.  计算实际减少的用户数，设置停止的时间间隔和每次停止的用户数
2.  异步方法创建降低QPS的Quartz任务
3.  通知worker减少用户数，有失败重试机制
4.  worker端根据recordId找到VUserGroup，启动GroupReducer线程执行具体的减少操作
5.  按照第一步的计算分批停止VUser线程，并且同步降低RateLimiter的速率

**增加用户**

1.  创建新的SceneItem配置，进行worker资源分配（资源分配逻辑跟启动时比较像，查剩余QPS->分配QPS）
2.  初始化并启动用户组（也跟启动阶段基本一致）

# 相关面试问题

## 架构设计与技术选型

1.微服务划分方式是否合理，其中某些服务是否能合并（比如project和provider），当前的设计有哪些优缺点？

`前面的模块划分介绍一下即可。project和provider可以考虑合并（职责有一定的重叠，测试资产的管理）`

`优点：服务职责清晰，支持独立部署开发，便于团队分工开发`

`缺点：服务间的调用链路长，延迟高，数据一致性的维护`

2.项目用到了mysql、mongo、influxdb、redis这四种存储，这四种存储的选型是否合理，是否会有数据一致性的挑战？

`mysql：Quartz数据（结构化存储），mongo：项目配置、脚本、变量、详细测试结果（灵活schema、高性能），influxdb：时序数据、性能指标，redis：变量缓存、结果数据缓存`

`redis一致性：`

*   `变量加载阶段：该场景是一次性的快照复制，任务启动后再修改变量不会影响已经启动的任务；如果加载过程出现失败/部分失败，会在每个变量加载后，轮询加载状态，确保加载成功`
*   `结果收集阶段：先写缓存，使用 Redis WATCH/MULTI/EXEC 合并 hash（按秒 key）并带重试，避免并发写冲突，保证缓存层局部一致。通过redis事务，挑出最大等待时间之前的数据并从redis删除，提交事务后写入influxdb和mongodb。`

    *   `redis内部通过乐观事务，一致性风险较小`
    *   `redis读完数据并从redis删除，再将数据持久化，中间如果collector服务故障，可能导致数据丢失（可以改顺序，先持久化再删除，然后通过去重索引之类的方式保证幂等）`

3.Eureka相比其他注册中心有什么优势？如何处理服务宕机？

`优势：与spring cloud生态集成效果好，支持服务健康检查，客户端缓存机制可以减少网络开销。`

`针对服务宕机：5s一次健康检查，关闭自我保护机制、自动剔除不健康的实例，客户端缓存避免频繁查询（3s刷新一次）。`

4.配置中心是如何设计的？如何实现配置的动态刷新和版本管理？配置变更如何避免服务重启？

`基于git仓库配置，支持环境隔离（test/prod）和版本控制`

`动态刷新：spring cloud config自动分发，支持RefreshScope注解自动刷新`

`配置变更热更新/变更推送/服务自动感知配置变化`

5.网关层的作用是什么？Zuul相比其他网关技术有什么特点？如何实现路由、负载均衡和熔断？网关如何处理高并发请求？

`网关作用：统一入口和路由、负载均衡、熔断保护、请求过滤`

`zuul的特点：基于servlet同步网关、支持动态路由、集成Hystrix熔断器`

`高并发请求：线程池隔离、请求超时控制，熔断降级控制`

6.为什么选择Kafka而不是RabbitMQ？当前从代码层面是如何确保消息的顺序性、可靠传输和避免消息丢失的？

`kafka：高吞吐量、适合大数据量场景，分区机制、支持水平扩展，消息持久化`

`消息发送的可靠性：批量发送（100ms一次），消息确认机制，失败重试，数据持久化`

7.系统的容错机制是如何设计的？包括哪些层面的容错保护？

`应用层配置Hystrix熔断器，部分场景设置了重试机制，服务降级和超时控制。`

8.系统的监控告警体系是如何构建的？包括哪些监控维度？

`应用监控：spring boot admin，业务监控：压测场景的执行状态，系统监控：JVM、内存、线程，中间件监控`

`健康检查、性能阈值、业务异常均有告警`

## 实现细节

1.压测场景的执行流程是怎样的？请详细描述从场景启动到结果收集的完整流程？

`参考场景执行部分`

2.Worker节点的资源分配算法是如何实现的？

`参考场景执行的资源分配部分`

3.虚拟用户管理是如何实现的？如何控制并发用户数量？虚拟用户（VUser）的创建、执行和销毁流程是怎样的？在运行时如何增加或减少虚拟用户数量？

`参考场景执行部分`

`VUser用户模型与生命周期：线程化执行（setup-action循环-teardown），按照loopcount设定循环次数，结果发送到kafka`

4.前置/后置用例的执行机制是什么？如何保证执行顺序？序列化机制（如Kryo）为什么选择它？

*   `Coordinator 在主流程前先执行 PRE（成功才继续），主流程结束后执行 POST。执行时将场景项转换为临时组数据，挑选单个 Worker 承载，执行完成后轮询状态直至成功/失败/超时。`
*   `Kryo 体积小、性能高、可自定义序列器（如 LongAdder/AtomicInteger），且 ThreadLocal 复用避免频繁创建，适合高频序列化变量/关联上下文。`

5.脚本执行引擎是如何设计的？支持哪些协议类型？Worker服务如何执行压测脚本？

`将脚本项转换为协议输入（变量替换、思考时间、断言），通过 IInput.send(Protocol) 发送请求，校验断言并记录上下文关联变量结果。`

`支持java和web协议`

6.变量管理系统的设计思路是什么？如何实现变量的作用域和生命周期管理？

*   `作用域`
    *   `LOCAL：单用户独享，深拷贝`
    *   `GROUP：用户组内共享，浅拷贝`
    *   `GLOBAL/CACHE：跨组共享（CSV 强制提升为 GLOBAL）`
*   `生命周期`
    *   `Provider 启动预热 CSV 到 Redis（按 recordId+variableId+scope 隔离），Worker 启动时创建数据池，回放结束清理或回灌。`

7.结果收集的实时性是如何保证的？数据聚合（如时间窗口）是如何设计的？

*   `实时链路`
    *   `Worker → Kafka（批量、定时发送）；Collector → 内存队列 → Redis Hash(按秒桶)。`
*   `聚合与窗口`
    *   `Redis 使用 WATCH/MULTI/EXEC 合并同一秒的统计；每 500ms 将“超过 MAX_WAIT_TIME 的时间桶”转存 Influx（全量指标点）与 Mongo（明细），维护 RecordTotal.lastTime 保证单调递增并丢弃迟到点。`

8.系统的日志收集和分析机制是什么？

*   `日志汇聚`
    *   `Worker 使用 Log4j2 Kafka Appender 输出日志到 Kafka user-logs 主题；通过 ELK（Elasticsearch+Logstash+Kibana）用于分析。`

*   `关联标识`
    *   `通过 MDC.put("recordId", ...) 为日志注入回放维度，便于跨节点关联检索。建议引入 OpenTelemetry + TraceId 贯穿 HTTP/Kafka。`

## 性能与扩展性

1.系统能够支持的最大并发用户数是多少？如何评估系统的性能瓶颈？（16核32G）

`支持4k左右个线程（32G需要给系统、JVM元空间、其他组件等，保守估计留给JVM堆栈24G，java11一般每个线程1M左右内存，考虑到各种变量、协议对象、序列化、结果上报等的开销，可以适当放大到4-6M，预计4k左右个线程）`

`评估方式：`

`持续提升并发 → 观察 Worker 的 CPU/Load/GC 时间/上下文切换数/堆使用 → 保持 95/99 响应时间和错误率稳定`

2.Worker节点的性能优化策略有哪些？如何提高单节点的处理能力？

*   `线程池参数合理化：区分系统池与 VUser 池，设置线程名、keepAliveSeconds、allowCoreThreadTimeOut、合适的队列长度，避免过大队列导致尾部延迟。`
*   `Kafka 生产端优化：启用压缩（lz4/snappy）、合适 linger.ms、batch.size，并使用 acks=all 与 retries；分区键设计保证 Collector 端并发可扩展。`
*   `Kryo/序列化复用 buffer，避免频繁分配；必要时对象池化热点对象。`

3.内存使用是如何优化的？有哪些内存泄漏的防护措施？

*   `VUser的teardown阶段会做ThreadLocal的清理`
*   `整个场景执行完会进行数据池的清理`

4.在Worker端，虚拟用户的大量创建如何避免内存泄漏？

5.通过 Gateway 调用 Coordinator 时，如何保证跨服务调用的幂等性？若 `COORD/scene/{id}/start`接口超时，如何避免重复调度？

`Coordinator通过一个本地锁LOCAL_WORKER_LOCK来确保幂等，并非分布式锁，因为Coordinator服务只部署一个`

6.结果数据从kafka传输至collector，如何保证消息不丢失，若某次产生海量数据，如何优化消息分区和消费并发度？结果收集的实时性如何保证？

`Worker 批发送：100 条一批、每 100ms 尝试 drain；使用 Spring Cloud Stream MessageChannel.send，无显式事务/确认。`

7.collector实时写入influxDB和mongodb，针对高频写入场景，如何设计写入性能优化？

*   `InfluxDB`
    *   `批量写: 按时间窗口与条数聚合（如每 5–20ms 或 1k 条）`
    *   `客户端参数：启用 gzip，控制每批 Line Protocol 字节数（<=1–2MB）。`

*   `MongoDB`
    *   `批量写: 使用 bulkWrite(ordered=false)；字段固定、Schema 稳定，避免文档“扩容搬迁”。当前是单条`
    *   `写关注: 高峰期可用 w=1,j=false（容忍轻微丢失，换吞吐）；重要数据通道使用 w=majority,j=true。`

*   `Collector 内部`
    *   `双缓冲队列+批处理线程池；I/O 与计算分池隔离。`
    *   `可观测: 写入延迟、批大小命中率、错误与重试次数、队列滞留时长报警。`

8.Worker 执行 HTTP 压测时，如何监控连接池泄露？

9.当压测过程中变量集需动态更新，如何保证Worker获取最新数据且不影响执行性能（redis数据池取数和本地变量生成，是否存在性能瓶颈，如何优化）

10.批量发送 Kafka 时，若进程崩溃导致结果丢失，如何通过本地 WAL（Write-Ahead Log）恢复？

*   `在入内存队列（KafkaSender.scriptsResultQueue）前，先顺序写入本地 WAL 文件（追加模式，记录长度+CRC+payload）。`

*   `批量发送成功后，以“高水位”提交 checkpoint 到 sidecar 文件（或在 WAL 中打已提交标记）；周期性截断已提交区间。`

*   `进程重启时：先回放 WAL 未提交段，按批次重发 Kafka；幂等通过消息 key（如 recordId+ts+seq）规避重复统计。`

11.Collector 写 InfluxDB 成功但写 MongoDB 失败时，如何通过定时任务修复数据？

`失败时写入redis重试序列，通过定时任务批量重写`

12.Collector写入MongoDB成功但InfluxDB失败，如何补偿？

*   `即时补偿`
    *   `在 InfluxDBService.write 捕获异常时，将 payload 序列化入 influx:retry Redis 列表；定时任务批量重投写。`
*   `事后补偿`
    *   `由 Mongo 明细重算 Influx 时序：遍历 LatencyDO 文档（或汇总 TOTAL_TS）构建 MeasData，再批量写回 Influx（历史回补任务，低优先级执行）`
*   `双写一致性策略`
    *   `引入“Collector Outbox”：先写 Redis outbox 记录，再并行写 Mongo/Influx；只有两边都成功才删 outbox；任一失败可由定时器继续投递，保证最终一致。`

## 故障处理与稳定性

1.当前系统的高可用性是如何保证的？有哪些容灾备份策略？

*   `现有机制`
    *   `微服务分层：Gateway/Coordinator/Collector/Worker/Register/Config 等可多实例部署，Kafka 解耦。`
    *   `Guardian: Spring Boot Admin 统一监控与告警。`
    *   `数据分层：MySQL（Quartz 元数据）、Mongo（明细）、InfluxDB（时序）、Redis（缓存/变量），具备天然分散风险。`

2.当前系统的故障恢复机制是什么？如何实现自动故障转移？

*   `现有机制`
    *   `Coordinator 的 RecordMonitor 周期拉取各 Worker 组状态，统计失联次数 MAX_LOST_COUNT，超过阈值丢弃该组，驱动状态机向下线/结束流转。`
*   `建议补强`
    *   `Worker 失联自动转移：为“可用 Worker 列表”做二次分配逻辑，将失联组的用户重新均衡到存活 Worker。`
    *   `服务层面：K8s/健康探针+自动重启。`

3.当前如何监控健康状态？有哪些健康检查机制？

*   `现有机制`
    *   `Spring Boot Actuator（可推断）+自定义 QpsHealthIndicator 暴露“estimatedQps vs optimalQps”健康状态。`
    *   `Guardian（Spring Boot Admin）聚合各服务健康。`
    *   `Prometheus + Grafana 统一看板与告警。`
*   `建议补强`
    *   `暴露线程池、队列深度、Kafka 生产/消费指标、Redis/DB 连接池指标；`
    *   `健康检查分级：liveness/readiness/severity，灰度摘除不健康实例。`

4.当前系统的限流熔断机制是如何设计的？如何防止系统雪崩？

*   `现有机制`
    *   `Worker VUser 使用 RateLimiter 控速，线程池拒绝策略：系统池 CallerRuns 回压，VUser 池 DiscardOldest（有丢任务风险）。`
*   `建议补强`
    *   `网关层限流（令牌桶/滑动窗口），下游超时/重试策略合理配置；Resilience4j 熔断/隔离舱/舱壁。`
    *   `统一背压：有界队列+调用方退避；降级策略见第6条。`

5.当前系统如何处理Worker节点的异常退出？如何保证任务的连续性？如何设计任务状态追踪和自动转移？

*   `现有机制`
    *   `RecordMonitor 通过 UsedGroup.lostCount 标记失联并最终丢弃该组；流程会进入 reducing/ending，通知 Collector/Worker 做收尾。`
*   `建议补强`
    *   `“在途任务”连续性：引入“组级再分配”，把未完成用户迁移到存活节点（需 Worker 支持幂等重建 VUser 状态或从起点重跑的业务接受度）。`
    *   `任务追踪：给每用户/组分配全局 id 和状态心跳，Coordinator 维护心跳表与超时重分配。`

6.当前系统的降级策略是什么？如何保证核心功能的可用性？

*   `现有策略雏形`
    *   `SceneController 在启动前校验 Collector/Coordinator 可用性，不可用则拒绝启动。`
*   `建议补强`
    *   `结果明细降级：关闭 DETAIL 细粒度上报，仅保留时序聚合。`
    *   `降采样/限流：下发较低 qpsPerSecond、暂停新场景，保核心场景。`
    *   `只读模式：DB 写失败进入只读（停止生成报告，仅展示实时内存聚合）。`

7.当前系统如何保证分布式事务的一致性？有哪些事务管理策略？

*   `现状`
    *   `Collector 写 Influx 与 Mongo 非事务一致；通过 Redis/内存中转并独立写。`
*   `建议`
    *   `事件最终一致：Outbox（Redis/Mongo）+投递器，双写成功才删除；失败侧进入重试队列与死信队列。`
    *   `幂等键：基于 (recordId, ts, type, seq)，避免重复插入/重复统计。`

8.压测可能引发连接泄露（如未关闭的HTTP连接）或线程阻塞。如何规避？

*   `连接`
    *   `强制 try-with-resources 关闭 CloseableHttpResponse 并消费实体；暴露 PoolingHttpClientConnectionManager leased/available 指标；启用 validateAfterInactivity(>0)。`
*   `线程`

    *   `所有线程池有界队列+合理拒绝策略（优先 CallerRuns）；避免在 Listener/回调中执行重 IO；阻塞位置增加超时和取消。`

9.出现以下任意故障时，当前的故障恢复策略是什么？是否有建议的故障恢复方案？（任意服务出现故障？4种数据库之一宕机？写redis/mongo/influxdb失败？kafka的lag突增？kafka消息连续处理失败？）

*   `任意服务故障`
    *   `通过 Boot Admin/Actuator 探活，K8s/进程守护自动拉起；流量摘除不健康实例。`
*   `四类数据库之一宕机`
    *   `Redis 宕机：变量读取退化为本地缓存与限流；恢复后重建缓存。`
    *   `Mongo 失败：时序可用，明细入重试队列，后补写。`
    *   `Influx 失败：明细可用，时序入重试队列或离线回放（由明细重算）。`
    *   `MySQL（Quartz）宕机：调度暂停，恢复后继续执行；建议主从或 MGR。`
*   `写 Redis/Mongo/Influx 失败`
    *   `本地/Redis retry 队列 + 定时补偿。`
*   `Kafka lag 突增`
    *   `临时提升分区并发/消费者实例数；降采样/限速生产；定位热点分区与慢消费者。`
*   `Kafka 消息连续失败`
    *   `重试上限+DLQ；告警与人工介入；幂等消费确保可重放。`

10.当前是否会定期对比 InfluxDB、MongoDB和redis的明细数据总量？如果没有，是否有必要增加对比？如何增加？

*   `现状：未见对比任务。`
*   `建议：增加“对账任务”`

    *   `以 recordId 维度，统计 Redis 时间窗口条数、Mongo 文档数、Influx 时间序列点数，允许容差（迟到）；差异超阈值触发补偿作业。`
    *   `可在 Collector 加 @Scheduled 周期执行，输出仪表盘/告警。`

11.如果不同的worker服务时间不同步，是否会导致问题？如何解决？

*   `影响`
    *   `Collector 以时间戳排序聚合；ResultGather 对“历史数据”判定会将过旧数据丢至 lost 队列，时间漂移会导致异常。`
*   `方案`
    *   `NTP 同步所有节点；应用层允许小漂移窗口，接收迟到数据并按 ts 归位；将“历史丢弃”阈值适度放宽并记录补偿队列。`

12.当压测结果异常时，如何快速定位瓶颈（比如是Worker执行慢还是Collector堆积）？是否集成Trace系统？如果没有，有没有推荐的方案？

*   快速定位
    *   看 Kafka lag（Collector 堆积）、Worker 线程池/CPU/GC（执行慢）、Collector 写库时延与错误率；RecordMonitor 的状态机日志用于判断处于 starting/running/reducing 哪一步卡住。
*   Trace
    *   当前未见链路追踪接入；建议 OpenTelemetry（OTLP）+ Jaeger/Tempo，透传 traceId/spanId 到 Kafka header 与日志 MDC，打通 Gateway→Coordinator→Worker→Collector 全链路。

