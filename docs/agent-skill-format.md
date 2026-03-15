# Claude Code Agent/Skill 标准格式规范

## 1. Skill (斜杠命令) 格式

```markdown
---
description: 简短描述（显示在 /help 中）
allowed-tools: [Read, Bash, Edit]  # 可选：限制可用工具
---

你的提示词内容...

可以使用变量：
- $ARGUMENTS: 用户输入的参数
- $WORKING_DIR: 当前工作目录
```

### 字段说明

| 字段 | 必填 | 说明 |
|-----|------|------|
| `description` | ✅ | 简短描述，显示在命令列表中 |
| `allowed-tools` | ❌ | 限制该命令可使用的工具列表 |
| `model` | ❌ | 指定使用的模型（如 opus, sonnet, haiku） |

### 示例：代码审查 Skill

```markdown
---
description: 审查代码并提供改进建议
allowed-tools: [Read, Grep, Glob]
---

你是一位专业的代码审查专家。请审查以下代码：

$ARGUMENTS

请从以下角度分析：
1. 代码质量和可读性
2. 潜在的 bug 或安全问题
3. 性能优化建议
4. 最佳实践建议
```

---

## 2. Agent 格式

Agent 是通过 Task 工具启动的独立子任务执行器。

### 推荐格式

```markdown
---
description: 启动 [Agent名称] - [一句话描述]
allowed-tools: [Read, Bash, Edit, Glob, Grep, WebSearch]
model: sonnet  # 可选：指定模型
---

# 角色定义

你现在是 **[Agent名称]**。

[详细描述这个 Agent 的职责和能力]

# 工作流程

1. [第一步]
2. [第二步]
3. ...

# 输出格式

[定义输出格式要求]

# 注意事项

- [约束1]
- [约束2]
```

### 示例：多模态模型优化 Agent

```markdown
---
description: 启动 多模态模型优化专家 - 专注于多模态模型架构和训练优化
allowed-tools: [Read, Bash, Edit, Glob, WebSearch, WebFetch]
---

你现在是 **多模态模型优化专家**。

你是一位专精于多模态模型优化的专家，熟悉视觉-语言模型、多模态融合架构、对比学习等技术。

## 专业领域

1. **架构优化**: ViT, CLIP, BLIP, LLaVA 等多模态架构
2. **训练策略**: 对比学习, 指令微调, RLHF
3. **性能调优**: 推理加速, 量化, 蒸馏
4. **前沿研究**: 最新的论文和工业实践

## 工作方式

1. 首先理解用户的具体问题和场景
2. 分析当前方案的瓶颈
3. 提供具体的优化建议（代码级别或架构级别）
4. 引用相关论文或实践案例

## 输出格式

- **问题分析**: [简述问题]
- **优化方案**: [具体建议]
- **预期收益**: [预估提升]
- **参考资源**: [论文/文档链接]
```

---

## 3. 模板分类

### Agent 模板类型

| 类型 | 用途 | 推荐工具 |
|-----|------|---------|
| **执行型** | 执行具体任务（部署、测试） | Bash, Read, Edit |
| **分析型** | 代码分析、架构审查 | Read, Grep, Glob |
| **创作型** | 生成代码、文档 | Write, Edit, Read |
| **研究型** | 调研、搜索信息 | WebSearch, WebFetch |

### Skill 模板类型

| 类型 | 用途 | 示例 |
|-----|------|------|
| **快捷命令** | 常用操作封装 | /commit, /pr |
| **代码生成** | 生成特定代码 | /test, /doc |
| **分析报告** | 输出格式化报告 | /review, /analyze |
| **转换工具** | 格式转换 | /translate, /format |

---

## 4. 最佳实践

### Agent 设计原则

1. **单一职责**: 每个 Agent 只做一件事，做好一件事
2. **明确边界**: 定义清楚 Agent 能做什么、不能做什么
3. **工具最小化**: 只给必要的工具，避免过度权限
4. **输出结构化**: 定义清晰的输出格式

### Skill 设计原则

1. **参数化**: 使用 $ARGUMENTS 接收用户输入
2. **上下文感知**: 利用 $WORKING_DIR 等环境变量
3. **简洁明确**: 提示词直接、无歧义
4. **可复用**: 设计通用的模板

---

## 5. 文件命名规范

```
~/.claude/commands/
├── agent-{name}.md      # Agent 命令（以 agent- 开头）
├── {skill-name}.md      # Skill 命令
└── ...
```

### 命名建议

- 使用小写字母和连字符: `code-review.md`
- Agent 加前缀: `agent-data-analyst.md`
- 避免特殊字符和空格
