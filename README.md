# 전역하는 게임

지인들과 함께 즐길 미니게임 모음입니다.

## 전역 계단

계단을 끝까지 오르면 전역한다는 소문이 있습니다. 노란 발판이 있는 방향을 골라 끝없이 오르며, 발을 헛디디거나 안개에 따라잡히면 이번 도전이 끝납니다. 모바일에서는 화면 아래 버튼을 누르고, 키보드에서는 왼쪽과 오른쪽 방향키를 사용합니다.

## 로컬에서 실행

저장소 루트에서 다음 명령을 실행한 뒤 [로컬 게임 화면](http://127.0.0.1:8000/)을 엽니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

## GitHub Pages에서 게시

저장소의 `Settings → Pages`에서 게시 방식을 `Deploy from a branch`로 선택합니다. 브랜치는 `main`, 폴더는 `/docs`로 지정합니다. [GitHub Pages 게시 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-from-a-branch)

## 미니게임 추가

게임을 정하면 `docs/minigames.js`의 `minigames` 배열에 다음 속성을 가진 항목을 추가합니다.

| 속성 | 역할 |
| --- | --- |
| `id` | URL에 쓰이는 고유 문자열입니다. 영문 소문자, 숫자, 하이픈을 사용합니다. |
| `title` | 미니게임 목록과 실행 화면에 표시할 이름입니다. |
| `mount(container)` | `container`에 게임을 실행합니다. 타이머나 이벤트를 해제해야 한다면 화면을 떠날 때 호출할 함수를 반환합니다. |
