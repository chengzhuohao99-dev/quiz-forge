#!/usr/bin/env sh
# quiz-forge 一键安装（macOS / Linux）
# 用法：
#   sh install.sh              # 装到 ~/.agents/skills/quiz-forge
#   sh install.sh claude       # 装到 ~/.claude/skills/quiz-forge
#   sh install.sh project      # 装到当前目录 .agents/skills/quiz-forge
set -e
TARGET="${1:-dsh}"
REPO="chengzhuohao99-dev/quiz-forge"
BRANCH="main"

case "$TARGET" in
  claude)  DEST="$HOME/.claude/skills/quiz-forge" ;;
  project) DEST="$(pwd)/.agents/skills/quiz-forge" ;;
  *)       DEST="$HOME/.agents/skills/quiz-forge" ;;
esac

echo "目标目录: $DEST"
mkdir -p "$(dirname "$DEST")"
if [ -e "$DEST" ]; then
  mv "$DEST" "$DEST.bak-$(date +%Y%m%d%H%M%S)"
  echo "已备份旧版本"
fi

ok=0
if command -v git >/dev/null 2>&1; then
  echo "方式 1/2：git clone ..."
  if git clone --depth 1 --branch "$BRANCH" "https://github.com/$REPO.git" "$DEST" 2>/dev/null && [ -f "$DEST/SKILL.md" ]; then
    ok=1
  fi
fi

if [ "$ok" -eq 0 ]; then
  echo "方式 2/2：下载 zip ..."
  TMP="$(mktemp -d)"
  if curl -fsSL "https://codeload.github.com/$REPO/zip/refs/heads/$BRANCH" -o "$TMP/qf.zip"; then
    unzip -q "$TMP/qf.zip" -d "$TMP"
    INNER="$(find "$TMP" -maxdepth 1 -mindepth 1 -type d | head -n 1)"
    mv "$INNER" "$DEST"
    ok=1
  fi
  rm -rf "$TMP"
fi

if [ "$ok" -eq 0 ]; then
  echo "安装失败：请手动执行 git clone https://github.com/$REPO.git \"$DEST\""
  exit 1
fi

echo ""
echo "安装完成：$DEST"
echo "接着对 AI 说：「用 quiz-forge 把这份题库做成刷题网页」"
