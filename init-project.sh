#!/bin/bash
# Usage: bash init-project.sh
# Run once after cloning to initialize project settings.
#
# What this script does:
#   1. Port replacement     - Find available local ports and replace placeholders
#   2. Project name replace - Replace 'yntskit' with the actual repository name
#   3. VSCode tab color     - Randomize the window title bar color

# bash で実行されているか確認（sh で実行されると process substitution などが使えない）
if [ -z "${BASH_VERSION:-}" ] || { case ":${SHELLOPTS:-}:" in *:posix:*) true;; *) false;; esac; }; then
    echo "エラー: このスクリプトは bash で実行してください。" >&2
    echo "  bash init-project.sh" >&2
    exit 1
fi

set -e

# =============================================================================
# 1. Port Replacement
# =============================================================================
echo "[1/3] Port Replacement"
echo "Finding available ports..."

# Docker の既存コンテナ（停止中含む）が予約しているホストポートを収集する。
# lsof は「いまリッスンしているポート」しか見えないため、停止中のコンテナが
# 起動時に掴むホストポートと衝突するのを防ぐ。
DOCKER_RESERVED_PORTS=()
if command -v docker &>/dev/null && docker info &>/dev/null 2>&1; then
    container_ids=$(docker ps -a -q 2>/dev/null || true)
    if [ -n "$container_ids" ]; then
        while IFS= read -r p; do
            [ -n "$p" ] && DOCKER_RESERVED_PORTS+=("$p")
        done < <(echo "$container_ids" | xargs docker inspect --format '{{range $p, $conf := .HostConfig.PortBindings}}{{range $conf}}{{.HostPort}}{{"\n"}}{{end}}{{end}}' 2>/dev/null | grep -v '^$' | sort -u)
    fi
fi

if [ ${#DOCKER_RESERVED_PORTS[@]} -gt 0 ]; then
    echo "  Docker reserved ports (incl. stopped containers): ${DOCKER_RESERVED_PORTS[*]}"
fi

# 第1引数: 開始ポート、第2引数以降: 除外ポート（既に割り当て済みのもの）
find_available_port() {
    local port=$1
    shift
    local excluded=("$@")
    while true; do
        if lsof -i :"$port" &>/dev/null 2>&1; then
            port=$((port + 1))
            continue
        fi
        local skip=false
        for ex in "${DOCKER_RESERVED_PORTS[@]}"; do
            if [ "$ex" = "$port" ]; then
                skip=true
                break
            fi
        done
        [ "$skip" = true ] && { port=$((port + 1)); continue; }
        for ex in "${excluded[@]}"; do
            if [ "$ex" = "$port" ]; then
                skip=true
                break
            fi
        done
        [ "$skip" = true ] && { port=$((port + 1)); continue; }
        break
    done
    echo "$port"
}

PORT_POSTGRES=$(find_available_port 5432)
PORT_RUSTFS=$(find_available_port 9000 "$PORT_POSTGRES")
PORT_RUSTFS_CONSOLE=$(find_available_port 9001 "$PORT_POSTGRES" "$PORT_RUSTFS")
PORT_API=$(find_available_port 5000 "$PORT_POSTGRES" "$PORT_RUSTFS" "$PORT_RUSTFS_CONSOLE")
PORT_WEB=$(find_available_port 3000 "$PORT_POSTGRES" "$PORT_RUSTFS" "$PORT_RUSTFS_CONSOLE" "$PORT_API")

echo "  PostgreSQL       : $PORT_POSTGRES"
echo "  RustFS API       : $PORT_RUSTFS"
echo "  RustFS Console   : $PORT_RUSTFS_CONSOLE"
echo "  API server       : $PORT_API"
echo "  Web server       : $PORT_WEB"

# .env.local.template -> .env.local (copy before replacement)
ENV_TEMPLATES=(
    ".devcontainer/docker-compose.yml"
    "api/.env.local"
    "web/.env.local"
    "python/.env.local"
)
for env_file in "${ENV_TEMPLATES[@]}"; do
    if [ -f "${env_file}.template" ]; then
        cp "${env_file}.template" "$env_file"
        echo "  - Copied ${env_file}.template -> $env_file"
    fi
done

PORT_TARGET_FILES=(
    ".devcontainer/docker-compose.yml"
    "api/.env.local"
    "web/.env.local"
    "python/.env.local"
)

for file in "${PORT_TARGET_FILES[@]}"; do
    if [ -f "$file" ]; then
        sed -i.bak \
            -e "s/__PORT_POSTGRES__/$PORT_POSTGRES/g" \
            -e "s/__PORT_RUSTFS_CONSOLE__/$PORT_RUSTFS_CONSOLE/g" \
            -e "s/__PORT_RUSTFS__/$PORT_RUSTFS/g" \
            -e "s/__PORT_API__/$PORT_API/g" \
            -e "s/__PORT_WEB__/$PORT_WEB/g" \
            "$file"
        rm -f "${file}.bak"
        echo "  - Updated $file"
    fi
done

echo ""

# =============================================================================
# 2. Project Name Replacement
# =============================================================================
echo "[2/3] Project Name Replacement"

REPO_NAME=""
if command -v git &>/dev/null && git rev-parse --git-dir &>/dev/null; then
    REMOTE_URL=$(git remote get-url origin 2>/dev/null || echo "")
    if [ -n "$REMOTE_URL" ]; then
        REPO_NAME=$(echo "$REMOTE_URL" | sed -E 's|.*[:/]([^/]+)/([^/]+)(\.git)?$|\2|' | sed 's/\.git$//')
    fi
fi

if [ "$REPO_NAME" != "yntskit" ] && [ -n "$REPO_NAME" ]; then
    echo "Replacing 'yntskit' -> '$REPO_NAME'..."

    find . -type f \( -name "*.md" -o -name "*.json" -o -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.yml" -o -name "*.yaml" -o -name "*.sh" \) \
        | grep -v node_modules \
        | grep -v .git \
        | grep -v "pnpm-lock.yaml" \
        | while read -r file; do
            if grep -q "yntskit" "$file" 2>/dev/null; then
                sed -i.bak "s/yntskit/$REPO_NAME/g" "$file"
                rm -f "${file}.bak"
                echo "  - Updated $file"
            fi
        done

    if command -v git &>/dev/null && git rev-parse --git-dir &>/dev/null; then
        if ! git diff --quiet || ! git diff --cached --quiet || [ -n "$(git ls-files --others --exclude-standard)" ]; then
            git add .
            git commit -m "chore: initialize project from template" || echo "Warning: Failed to commit. Please commit manually."
        fi
    fi
else
    echo "Repository name is 'yntskit' or could not be determined. Skipping."
fi

echo ""

# =============================================================================
# 3. VSCode Tab Color Replacement
# =============================================================================
echo "[3/3] VSCode Tab Color Replacement"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SETTINGS_JSON="$SCRIPT_DIR/.vscode/settings.json"

if [ "$REPO_NAME" = "yntskit" ] || [ -z "$REPO_NAME" ]; then
    echo "Repository name is 'yntskit'. Skipping."
else
    R=$((RANDOM % 256))
    G=$((RANDOM % 256))
    B=$((RANDOM % 256))
    RANDOM_COLOR=$(printf "#%02X%02X%02X" $R $G $B)

    if grep -q "#FFFF00" "$SETTINGS_JSON" 2>/dev/null; then
        sed -i.bak "s/#FFFF00/$RANDOM_COLOR/g" "$SETTINGS_JSON"
        rm -f "${SETTINGS_JSON}.bak"
        echo "  titleBar color: #FFFF00 -> $RANDOM_COLOR"

        if command -v git &>/dev/null && git rev-parse --git-dir &>/dev/null; then
            if ! git diff --quiet "$SETTINGS_JSON" 2>/dev/null; then
                git add "$SETTINGS_JSON"
                git commit -m "chore: set random color for titleBar.activeBackground" || echo "Warning: Failed to commit. Please commit manually."
            fi
        fi
    else
        echo "No #FFFF00 found in .vscode/settings.json. Skipping."
    fi
fi

echo ""
echo "Done."
