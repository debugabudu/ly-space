---
title: "metersphere"
date: 2025-05-29
visibility: private
summary: "metersphere"
slug: metersphere
draft: false
---

# 项目架构

## 架构图

![MeterSphere 架构图](assets/metersphere-architecture.png)

## 外部依赖

*   MySQL：HikariCP做连接池管理，存组织信息、用户信息、项目信息、接口定义、接口用例、测试计划、测试报告、缺陷数据
*   Redis：客户端使用Redisson，作用-缓存用户会话信息、接口测试结果缓存、分布式锁、消息队列
*   Kafka：测试执行结果通知、日志收集、异步任务处理
*   MinIO：文件存储，测试用例附件、接口测试文件、测试报告文件、用户上传文件
*   JMeter：调用JMeter API进行脚本执行

## 监控告警

*   数据库：连接数、查询性能、存储空间
*   Redis：内存使用率、连接数、命中率
*   Kafka：消息积压、消费延迟、分区状态
*   MinIO：存储使用率、请求响应时间、错误率

# 业务流程

## 接口测试

### 时序图

![接口测试时序图](assets/metersphere-api-test-sequence.png)

### 模型交互

![接口测试模型交互](assets/metersphere-api-test-model.png)

### 系统交互

![接口测试系统交互](assets/metersphere-api-test-system.png)

## 功能用例评审

### 时序图

![功能用例评审时序图](assets/metersphere-case-review-sequence.png)

### 系统交互

![功能用例评审系统交互](assets/metersphere-case-review-system.png)

## 测试计划执行

### 时序图

![测试计划执行时序图](assets/metersphere-test-plan-sequence.png)

### 模型交互

![测试计划模型交互](assets/metersphere-test-plan-model.png)

### 系统交互

![测试计划系统交互](assets/metersphere-test-plan-system.png)

## 缺陷创建/更新

### 系统交互

![缺陷创建更新系统交互](assets/metersphere-defect-system.png)
