(function (root) {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function win(a) {
    for (const [x, y, z] of L) { const v = a[x]; if (v && v < 3 && v === a[y] && v === a[z]) return v; }
    return a.every(v => v) ? 3 : 0;
  }
  class Game {
    constructor(n, str) {
      this.n = n;
      this.P = [1];
      for (let i = 1; i <= n; i++) this.P.push(this.P[i - 1] * 9);
      this.cells = new Uint8Array(this.P[n]);
      this.res = [];
      for (let k = 0; k < n; k++) this.res.push(new Uint8Array(this.P[k]));
      this.turn = 1; this.last = -1; this.moves = []; this.focus = null;
      str = str || '';
      for (let i = 0; i + n <= str.length; i += n) this.play(parseInt(str.slice(i, i + n), 9));
    }
    play(ci) {
      const n = this.n, P = this.P;
      this.cells[ci] = this.turn;
      for (let k = n - 1; k >= 0; k--) {
        const idx = Math.floor(ci / P[n - k]);
        const src = k === n - 1 ? this.cells : this.res[k + 1];
        const r = win(src.subarray(idx * 9, idx * 9 + 9));
        if (this.res[k][idx] === r) break;
        this.res[k][idx] = r;
      }
      this.last = ci; this.moves.push(ci); this.turn = 3 - this.turn;
    }
    open(k, idx) {
      const P = this.P;
      for (let q = 0; q <= k; q++) if (this.res[q][Math.floor(idx / P[k - q])]) return false;
      return true;
    }
    playable(b) { return this.open(this.n - 1, b); }
    allowed() {
      const n = this.n, P = this.P, N = P[n - 1], S = new Set();
      this.focus = null;
      if (this.res[0][0]) return S;
      if (this.last >= 0) {
        const bt = this.last % N;
        if (this.playable(bt)) { S.add(bt); this.focus = [n - 1, bt]; return S; }
        for (let j = 1; j < n; j++) {
          const idx = Math.floor(bt / P[j]);
          if (this.open(n - 1 - j, idx)) {
            for (let b = idx * P[j]; b < (idx + 1) * P[j]; b++) if (this.playable(b)) S.add(b);
            this.focus = [n - 1 - j, idx];
            return S;
          }
        }
      }
      for (let b = 0; b < N; b++) if (this.playable(b)) S.add(b);
      return S;
    }
  }
  Game.SYM = ['', 'X', 'O', 'D'];
  root.Game = Game;
})(typeof module !== 'undefined' ? module.exports : window);
