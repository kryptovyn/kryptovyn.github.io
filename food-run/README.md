# 떨어지는 음식 피하기

장보기 카트를 밀고 식탁 끝 결승선까지 달리는 3D 웹 게임이에요. https://kryptovyn.github.io/food-run/

- 화면: three.js(MIT). 빛은 블렌더에서 미리 계산했어요.
- 모형 · 무늬 · 방 사진: [Poly Haven](https://polyhaven.com)(CC0). 카트와 결승선 천막은 직접 만들었어요.
- 받는 파일은 `world.bin`(= `world.glb`를 `tools/slim.py`로 줄인 것). 굽고 나면 `work/go.sh`가 같이 만든다. 올릴 때 index.html의 `game.js?v=` 숫자를 바꾼다.
- 처음 온 사람 시간: `node tools/cold.mjs <주소> <이름> [메가비트]`. 끊김 시험 서버: `python tools/stall.py 8843`.
