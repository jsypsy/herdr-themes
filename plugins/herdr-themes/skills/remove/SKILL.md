---
description: herdr 앱에서 설치한 테마를 제거하고 기본 레이아웃으로 되돌린다
argument-hint: "<테마>"
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/kit/uninstall.mjs"*)
---

사용자가 적은 테마: $ARGUMENTS

아래 명령을 한 번 실행하고 결과를 짧게 알린다. `<테마>` 자리에는 사용자가 적은 이름을 넣는다. 적지 않았으면 테마 없이 실행해 나온 목록을 보여 주고 고르게 한다. 실패하면 출력된 오류를 그대로 보여 준다.

```
node "${CLAUDE_PLUGIN_ROOT}/kit/uninstall.mjs" <테마>
```
