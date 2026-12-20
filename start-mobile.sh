#!/usr/bin/env sh
# 在 macOS / Linux 上起一个本地服务，让手机可以访问刷题页
# 用法： sh start-mobile.sh [端口]   （默认 8000）
cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
IP=""
if command -v ipconfig >/dev/null 2>&1; then
  IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)"
fi
if [ -z "$IP" ] && command -v hostname >/dev/null 2>&1; then
  IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
fi
if [ -z "$IP" ] && command -v ip >/dev/null 2>&1; then
  IP="$(ip -4 addr show scope global 2>/dev/null | awk '/inet /{print $2}' | cut -d/ -f1 | head -n1)"
fi

echo "================================================"
echo "  刷题页 · 手机访问服务"
echo "================================================"
echo
echo "  1. 手机和电脑连同一个 WiFi"
echo "  2. 手机浏览器打开："
[ -n "$IP" ] && echo "       http://$IP:$PORT/"
echo "     电脑本地：http://127.0.0.1:$PORT/"
echo
echo "  按 Ctrl+C 停止服务"
echo "------------------------------------------------"
exec python3 -m http.server "$PORT" --bind 0.0.0.0