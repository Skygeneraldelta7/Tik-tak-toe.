(function (root) {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function win(a) {
    for (const [x, y, w] of L) if (a[x] && a[x] !== 'D' && a[x] === a[y] && a[y] === a[w]) return a[x];
    return a.every(v => v) ? 'D' : null;
  }
  class Game {
    constructor(str) {
      this.cells = Array.from({length: 9}, () => Array.from({length: 9}, () => Array(9).fill(null)));
      this.sr = Array.from({length: 9}, () => Array(9).fill(null));
      this.mr = Array(9).fill(null);
      this.big = null; this.turn = 'X'; this.target = null; this.moves = [];
      str = str || '';
      for (let i = 0; i + 2 < str.length; i += 3) this.play(+str[i], +str[i + 1], +str[i + 2]);
    }
    play(m, s, c) {
      this.cells[m][s][c] = this.turn;
      this.sr[m][s] = win(this.cells[m][s]);
      this.mr[m] = win(this.sr[m]);
      this.big = win(this.mr);
      this.moves.push([m, s, c]);
      this.target = [s, c];
      this.turn = this.turn === 'X' ? 'O' : 'X';
    }
    allowed() {
      const S = new Set();
      if (this.big) return S;
      const ok = (m, s) => this.mr[m] === null && this.sr[m][s] === null;
      if (this.target) {
        const [tm, ts] = this.target;
        if (this.mr[tm] === null) {
          if (ok(tm, ts)) { S.add(tm * 9 + ts); return S; }
          for (let s = 0; s < 9; s++) if (ok(tm, s)) S.add(tm * 9 + s);
          return S;
        }
      }
      for (let m = 0; m < 9; m++) for (let s = 0; s < 9; s++) if (ok(m, s)) S.add(m * 9 + s);
      return S;
    }
  }
  root.Game = Game;
})(typeof module !== 'undefined' ? module.exports : window);
