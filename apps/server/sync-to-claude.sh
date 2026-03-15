#!/bin/bash
# 同步 Companion 的 Skill 和 Agent 到 Claude Code

COMMANDS_DIR="$HOME/.claude/commands"
SKILLS_FILE="$HOME/.claude-companion/skills.json"
AGENTS_FILE="$HOME/.claude-companion/agents.json"

# 确保目录存在
mkdir -p "$COMMANDS_DIR"

# 同步 Skills -> Commands
if [ -f "$SKILLS_FILE" ]; then
  echo "同步 Skills..."

  # 读取 skills 并为每个创建命令文件
  cat "$SKILLS_FILE" | jq -c '.[]' | while read skill; do
    id=$(echo "$skill" | jq -r '.id')
    name=$(echo "$skill" | jq -r '.name')
    description=$(echo "$skill" | jq -r '.description')
    prompt=$(echo "$skill" | jq -r '.prompt')

    if [ "$id" != "null" ] && [ -n "$id" ]; then
      cat > "$COMMANDS_DIR/$id.md" << EOF
---
description: $description
---

$prompt
EOF
      echo "  ✓ 创建命令: /$id ($name)"
    fi
  done
fi

# 同步 Agents -> Task Agent 文件
if [ -f "$AGENTS_FILE" ]; then
  echo "同步 Agents..."

  cat "$AGENTS_FILE" | jq -c '.[]' | while read agent; do
    id=$(echo "$agent" | jq -r '.id')
    name=$(echo "$agent" | jq -r '.name')
    description=$(echo "$agent" | jq -r '.description')
    systemPrompt=$(echo "$agent" | jq -r '.systemPrompt // ""')
    tools=$(echo "$agent" | jq -r '.tools | join(", ")')

    if [ "$id" != "null" ] && [ -n "$id" ] && [ "$id" != "test-agent" ]; then
      cat > "$COMMANDS_DIR/agent-$id.md" << EOF
---
description: 启动 $name Agent - $description
allowed-tools: [$tools]
---

你现在是 **$name**。

$description

$systemPrompt

请根据用户的请求执行任务。
EOF
      echo "  ✓ 创建 Agent 命令: /agent-$id ($name)"
    fi
  done
fi

echo ""
echo "完成！现在你可以在 Claude Code 中使用："
echo ""
ls -1 "$COMMANDS_DIR"/*.md 2>/dev/null | xargs -I {} basename {} .md | while read cmd; do
  echo "  /$cmd"
done
