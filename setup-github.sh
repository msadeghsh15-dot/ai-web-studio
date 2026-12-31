#!/usr/bin/env bash
set -euo pipefail
REPO_NAME="${1:-ai-web-studio}"
git init -b main
git add -A
git commit -m "feat: initialize AI Web Studio 4-agent room"
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
  USER_NAME="$(gh api user -q .login)"
  gh api -X PUT "repos/$USER_NAME/$REPO_NAME/actions/permissions/workflow" -f default_workflow_permissions=write >/dev/null 2>&1 || true
  gh api -X POST "repos/$USER_NAME/$REPO_NAME/pages" -f source[branch]=main -f source[path]=/ >/dev/null 2>&1 || true
  echo "Repo: https://github.com/$USER_NAME/$REPO_NAME"
  echo "War Room: https://$USER_NAME.github.io/$REPO_NAME/warroom.html"
  echo "Live Site: https://$USER_NAME.github.io/$REPO_NAME/"
  echo "ROOM_STATE: https://raw.githubusercontent.com/$USER_NAME/$REPO_NAME/main/ROOM_STATE.md"
else
  read -rp "Enter empty GitHub repo .git URL: " GIT_URL
  git remote add origin "$GIT_URL"
  git push -u origin main
fi
