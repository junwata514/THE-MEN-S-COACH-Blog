/* ============================================================
   THE MEN'S COACH - enhance.js
   ------------------------------------------------------------
   このファイルは、既存の index.html / all-article.html /
   all-product.html / style.css を一切変更せずに、
   サイトへ「動き」と「質感」だけを追加するための拡張スクリプトです。

   設計方針
   ・既存CSS（style.css）は編集しない。必要なスタイルは、このJSが
     実行時に <style> タグを1つ自動生成して <head> に追加する。
   ・既存HTMLの構造・クラス名も変更しない。演出に必要な要素
     （ローディング画面／トップに戻るボタンなど）は
     すべてJSがその場で生成してDOMに追加する。
   ・このJSファイルが読み込まれなくても、元のページは今まで通り
     正常に表示・閲覧できる（あくまで「上乗せ」の演出という設計）。
   ・prefers-reduced-motion（アニメーション低減設定）や、
     マウスを持たない環境（スマホ・タブレット）にも配慮する。

   構成（上から順番に並んでいます）
   0. 共通設定・環境判定
   1. 演出用CSSの動的注入
   2. ローディングイントロ演出（白背景×フェード）
   3. スクロールで要素がふわっと現れる演出（IntersectionObserver）
   4. ヘッダーのスクロール連動（縮小＋影）
   5. 商品カードのマグネティック（傾き）ホバー
   6. パーティクルアート（dobre.agency風・マウスに反応する粒子シルエット）
   7. 「トップに戻る」ボタンの動的生成
   8. 内部リンク遷移時のフェードトランジション
   9. 初期化
   ============================================================ */

(function () {
  "use strict";

  /* ---------- 0. 共通設定・環境判定 ---------- */

  // OSやブラウザの「視差効果・アニメーションを減らす」設定を尊重する
  var REDUCED_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // マウス／トラックパッドなど「精密ポインタ」を持つ環境かどうか
  // （スマホ・タブレットではカスタムカーソルやチルト演出を無効化する）
  var HAS_FINE_POINTER = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;


  /* ---------- 1. 演出用CSSの動的注入 ---------- */
  /* style.cssは変更せず、演出専用のスタイルをJSからページに追加する。
     クラス名はすべて "tmc-" プレフィックスを付け、
     既存CSSのクラス（.active など）と衝突しないようにしている。 */
  function injectStyles() {
    var css = [
      /* ローディングイントロ（白背景×フェードアウトのシンプル演出） */
      ".tmc-loader{position:fixed;inset:0;z-index:9999;background:#FFFFFF;",
      "display:flex;align-items:center;justify-content:center;flex-direction:column;",
      "transition:opacity .6s ease, visibility .6s ease;}",
      ".tmc-loader.tmc-hide{opacity:0;visibility:hidden;pointer-events:none;}",
      ".tmc-loader-mark{font-family:'Noto Sans JP',sans-serif;font-weight:700;",
      "font-size:clamp(26px,4.5vw,52px);line-height:1.2;",
      "letter-spacing:.08em;color:#1A1A1A;text-align:center;padding:0 24px;",
      "opacity:0;transform:translateY(10px);",
      "animation:tmc-loader-in .7s ease forwards .1s;}",
      ".tmc-loader-sub{font-family:'Noto Sans JP',sans-serif;font-weight:500;",
      "font-size:11.5px;letter-spacing:.22em;color:#767676;",
      "margin-top:14px;opacity:0;",
      "animation:tmc-loader-fade .6s ease forwards .45s;}",
      "@keyframes tmc-loader-in{to{opacity:1;transform:translateY(0);}}",
      "@keyframes tmc-loader-fade{to{opacity:1;}}",

      /* ページ遷移フェード（内部リンククリック時） */
      "html.tmc-leaving body{opacity:0;transition:opacity .32s ease;}",
      "body{opacity:1;transition:opacity .32s ease;}",

      /* スクロール出現演出 */
      ".tmc-reveal{opacity:0;transform:translateY(22px);",
      "transition:opacity .7s ease, transform .7s ease;}",
      ".tmc-reveal.tmc-visible{opacity:1;transform:translateY(0);}",

      /* ヘッダーのスクロール連動 */
      "header{transition:box-shadow .3s ease;}",
      "header.tmc-scrolled{box-shadow:0 6px 24px rgba(0,0,0,0.06);}",
      "header.tmc-scrolled .header-inner{transition:padding .3s ease;",
      "padding-top:14px;padding-bottom:14px;}",

      /* 商品カードのチルト演出（transformのみ。構造は変更しない） */
      ".product-card{transition:transform .25s ease;transform-style:preserve-3d;}",

      /* dobre.agency風パーティクルアート（ヒーロー背景の装飾）
         粒子で描いたシルエットがヒーローの背面に浮かび、
         マウスを近づけると粒子が散り、離れると元の形に戻る。
         pointer-events:none なので、リンクやボタンの操作は一切妨げない。 */
      ".hero{position:relative;overflow:hidden;}",
      ".hero>*{position:relative;z-index:1;}",
      ".tmc-hero-art{position:absolute;inset:0;z-index:0;pointer-events:none;}",
      ".tmc-hero-art canvas{width:100%;height:100%;display:block;}",

      /* トップに戻るボタン */
      ".tmc-top-btn{position:fixed;right:24px;bottom:24px;z-index:40;",
      "width:44px;height:44px;border-radius:50%;background:#1A1A1A;color:#fff;",
      "border:none;cursor:pointer;font-size:14px;",
      "display:flex;align-items:center;justify-content:center;",
      "opacity:0;transform:translateY(10px);pointer-events:none;",
      "transition:opacity .3s ease, transform .3s ease, background .2s ease;}",
      ".tmc-top-btn.tmc-show{opacity:1;transform:translateY(0);pointer-events:auto;}",
      ".tmc-top-btn:hover{background:#333;}",

      /* アニメーション低減設定のユーザーへの配慮 */
      "@media (prefers-reduced-motion: reduce){",
      "  .tmc-reveal{opacity:1!important;transform:none!important;transition:none!important;}",
      "  .product-card{transition:none!important;}",
      "  .tmc-loader{transition:none!important;}",
      "}",

      /* ============================================================
         スマホ表示崩れの補正（既存 style.css は変更せず、ここで上書き）
         ・記事一覧：日付/カテゴリを1行目・タイトルを2行目に縦積みして整列
         ・商品グリッド：flex中央寄せインラインを打ち消し、はみ出しを解消
         ・記事末尾カード：画面幅に収め、中央に配置
         ============================================================ */
      "@media (max-width: 600px){",
      /* --- 記事一覧の各行を縦積みにして不揃いを解消 --- */
      "  .article-item{display:flex!important;flex-direction:column!important;",
      "    align-items:flex-start!important;gap:6px!important;padding:18px 0!important;}",
      "  .article-item .article-date{order:1;width:auto!important;font-size:11.5px!important;}",
      "  .article-item .article-cat{order:2;width:auto!important;text-align:left!important;}",
      "  .article-item .article-title{order:3;width:100%!important;flex:none!important;",
      "    font-size:16px!important;line-height:1.55!important;}",
      /* --- 商品グリッド：スマホは必ず2列。flex中央寄せの上書きを打ち消す --- */
      "  .product-grid{display:grid!important;",
      "    grid-template-columns:repeat(2,1fr)!important;gap:24px 14px!important;",
      "    justify-content:initial!important;}",
      "  .product-card{width:auto!important;}",
      /* --- 記事末尾の単体カードは画面内に収めて中央に --- */
      "  .article-product-wrap{max-width:88%!important;margin-left:auto!important;",
      "    margin-right:auto!important;}",
      /* --- 記事タイトル(h1)の行間を詰めて読みやすく --- */
      "  .article-header h1{line-height:1.45!important;}",
      "}",
    ].join("");

    var style = document.createElement("style");
    style.setAttribute("data-tmc-enhance", "true");
    style.textContent = css;
    document.head.appendChild(style);
  }


  /* ---------- 2. ローディングイントロ演出 ---------- */
  function initLoader() {
    var loader = document.createElement("div");
    loader.className = "tmc-loader";
    loader.innerHTML =
      '<div class="tmc-loader-mark">THE MEN\'S COACH</div>' +
      '<div class="tmc-loader-sub">MEN\'S SELF-IMPROVEMENT MEDIA</div>';
    document.body.appendChild(loader);

    var hide = function () {
      loader.classList.add("tmc-hide");
      window.setTimeout(function () {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      }, 650);
    };

    if (REDUCED_MOTION) {
      // 動きを減らしたい人には、演出をスキップしてすぐ隠す
      hide();
      return;
    }

    if (document.readyState === "complete") {
      window.setTimeout(hide, 450);
    } else {
      window.addEventListener("load", function () {
        window.setTimeout(hide, 450);
      });
    }
  }


  /* ---------- 3. スクロールで要素がふわっと現れる演出 ---------- */
  function initScrollReveal() {
    // 既存のセクション・カードなどに対して、クラス名を追加するだけ
    // （HTMLファイル自体は書き換えない。JSがDOM上でクラスを付与する）
    var targets = document.querySelectorAll(
      [
        ".section-heading",
        ".pillar",
        ".about-lead",
        ".article-item",
        ".product-card",
        ".breadcrumb",
        ".article-header",
        ".article-body > h2",
        ".article-body > p",
        ".experience-box",
        ".sns-row",
      ].join(",")
    );

    if (!targets.length) return;

    targets.forEach(function (el) {
      el.classList.add("tmc-reveal");
    });

    if (REDUCED_MOTION || !("IntersectionObserver" in window)) {
      // 監視できない・動きを減らしたい環境では、最初から表示状態にする
      targets.forEach(function (el) {
        el.classList.add("tmc-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("tmc-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }


  /* ---------- 4. ヘッダーのスクロール連動（縮小＋影） ---------- */
  function initHeaderScroll() {
    var header = document.querySelector("header");
    if (!header) return;

    var toggle = function () {
      if (window.scrollY > 24) {
        header.classList.add("tmc-scrolled");
      } else {
        header.classList.remove("tmc-scrolled");
      }
    };

    toggle();
    window.addEventListener("scroll", toggle, { passive: true });
  }


  /* ---------- 5. 商品カードのマグネティック（傾き）ホバー ---------- */
  function initCardTilt() {
    if (!HAS_FINE_POINTER || REDUCED_MOTION) return;

    var cards = document.querySelectorAll(".product-card");
    cards.forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width - 0.5;
        var py = (e.clientY - rect.top) / rect.height - 0.5;
        var tiltX = (py * -6).toFixed(2);
        var tiltY = (px * 6).toFixed(2);
        card.style.transform =
          "perspective(800px) rotateX(" +
          tiltX +
          "deg) rotateY(" +
          tiltY +
          "deg) translateY(-4px)";
      });
      card.addEventListener("mouseleave", function () {
        card.style.transform = "";
      });
    });
  }


  /* ---------- 6. パーティクルアート（dobre.agency風の背景装飾） ---------- */
  /* 「自分磨き」の象徴としてダンベルのシルエットを数千の粒子で描き、
     ヒーローセクションの背面に配置する。
     ・粒子はそれぞれ「ホームポジション（シルエットを構成する位置）」を持つ
     ・マウスが近づくと粒子が弾かれて散り、離れるとバネのように戻る
     ・常時ゆらゆらと微小に揺らぎ、静止画ではなく「生きた質感」を出す
     参考にした表現：dobre.agency のヒーロー（粒子で描かれたF1カー） */
  function initHeroParticles() {
    var hero = document.querySelector(".hero");
    if (!hero) return;

    var wrap = document.createElement("div");
    wrap.className = "tmc-hero-art";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    wrap.appendChild(canvas);
    hero.insertBefore(wrap, hero.firstChild);

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var particles = [];
    var mouse = { x: -9999, y: -9999 };
    var running = false;

    /* --- シルエット（ダンベル）をオフスクリーンに描き、粒子の配置点を抽出 --- */
    function buildParticles() {
      var rect = hero.getBoundingClientRect();
      var w = Math.max(rect.width, 320);
      var h = Math.max(rect.height, 320);
      canvas.width = w * DPR;
      canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      // オフスクリーンにダンベルの形を描く
      var off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      var octx = off.getContext("2d");
      octx.fillStyle = "#000";

      var cx = w / 2;
      var cy = h / 2;
      var dw = Math.min(w * 0.62, 760); // ダンベル全体の幅
      var barH = dw * 0.055;            // シャフトの太さ
      var plateInH = dw * 0.30;         // 内側プレートの高さ
      var plateInW = dw * 0.05;
      var plateOutH = dw * 0.21;        // 外側プレートの高さ
      var plateOutW = dw * 0.04;
      var gap = dw * 0.012;

      function rounded(x, y, rw, rh, r) {
        octx.beginPath();
        octx.moveTo(x + r, y);
        octx.arcTo(x + rw, y, x + rw, y + rh, r);
        octx.arcTo(x + rw, y + rh, x, y + rh, r);
        octx.arcTo(x, y + rh, x, y, r);
        octx.arcTo(x, y, x + rw, y, r);
        octx.fill();
      }

      // シャフト（中央バー）
      rounded(cx - dw / 2 + plateInW + plateOutW + gap * 2, cy - barH / 2,
              dw - (plateInW + plateOutW + gap * 2) * 2, barH, barH / 2);
      // 左右の内側プレート
      rounded(cx - dw / 2 + plateOutW + gap, cy - plateInH / 2, plateInW, plateInH, 6);
      rounded(cx + dw / 2 - plateOutW - gap - plateInW, cy - plateInH / 2, plateInW, plateInH, 6);
      // 左右の外側プレート
      rounded(cx - dw / 2, cy - plateOutH / 2, plateOutW, plateOutH, 6);
      rounded(cx + dw / 2 - plateOutW, cy - plateOutH / 2, plateOutW, plateOutH, 6);

      // 描いたシルエットのピクセルを間引きながら粒子化
      var data = octx.getImageData(0, 0, w, h).data;
      var GAP = 5; // 粒子の間隔（小さいほど高密度・高負荷）
      particles = [];
      for (var y = 0; y < h; y += GAP) {
        for (var x = 0; x < w; x += GAP) {
          var alpha = data[(y * w + x) * 4 + 3];
          if (alpha > 128) {
            particles.push({
              hx: x,               // ホームポジション
              hy: y,
              x: x + (Math.random() - 0.5) * 40,
              y: y + (Math.random() - 0.5) * 40,
              vx: 0,
              vy: 0,
              size: 1.1 + Math.random() * 1.5,
              alpha: 0.25 + Math.random() * 0.45,
              phase: Math.random() * Math.PI * 2,   // 揺らぎの位相
              speed: 0.4 + Math.random() * 0.8,     // 揺らぎの速さ
            });
          }
        }
      }
    }

    /* --- 毎フレームの更新・描画 --- */
    var t = 0;
    function frame() {
      if (!running) return;
      t += 0.016;
      var w = canvas.width / DPR;
      var h = canvas.height / DPR;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#2A2A28"; // 木炭のようなグレー

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];

        // ゆらぎ（ホームポジションの周りを常に微小に漂う）
        var wobX = Math.sin(t * p.speed + p.phase) * 1.4;
        var wobY = Math.cos(t * p.speed * 0.9 + p.phase) * 1.4;

        // マウス反発（近いほど強く弾かれる）
        var dx = p.x - mouse.x;
        var dy = p.y - mouse.y;
        var distSq = dx * dx + dy * dy;
        var R = 120;
        if (distSq < R * R) {
          var dist = Math.sqrt(distSq) || 1;
          var force = (1 - dist / R) * 6;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }

        // バネでホームへ戻る＋減衰
        p.vx += (p.hx + wobX - p.x) * 0.06;
        p.vy += (p.hy + wobY - p.y) * 0.06;
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;

        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      window.requestAnimationFrame(frame);
    }

    /* --- 静止描画（アニメーション低減設定の環境向け） --- */
    function drawStatic() {
      var w = canvas.width / DPR;
      var h = canvas.height / DPR;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#2A2A28";
      particles.forEach(function (p) {
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.hx, p.hy, p.size, p.size);
      });
      ctx.globalAlpha = 1;
    }

    /* --- マウス座標の取得（canvasはpointer-events:noneなのでwindowで拾う） --- */
    if (HAS_FINE_POINTER) {
      window.addEventListener(
        "mousemove",
        function (e) {
          var r = canvas.getBoundingClientRect();
          mouse.x = e.clientX - r.left;
          mouse.y = e.clientY - r.top;
        },
        { passive: true }
      );
    }

    /* --- リサイズ時は粒子を組み直す（負荷を抑えるためデバウンス） --- */
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        buildParticles();
        if (REDUCED_MOTION) drawStatic();
      }, 200);
    });

    buildParticles();
    if (REDUCED_MOTION) {
      // 動きを減らしたい人には、静止したシルエットだけを表示
      drawStatic();
    } else {
      running = true;
      window.requestAnimationFrame(frame);
    }
  }


  /* ---------- 7. 「トップに戻る」ボタンの動的生成 ---------- */
  function initBackToTop() {
    var btn = document.createElement("button");
    btn.className = "tmc-top-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", "ページの先頭に戻る");
    btn.textContent = "↑";
    document.body.appendChild(btn);

    var toggle = function () {
      if (window.scrollY > 480) {
        btn.classList.add("tmc-show");
      } else {
        btn.classList.remove("tmc-show");
      }
    };
    toggle();
    window.addEventListener("scroll", toggle, { passive: true });

    btn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: REDUCED_MOTION ? "auto" : "smooth",
      });
    });
  }


  /* ---------- 8. 内部リンク遷移時のフェードトランジション ---------- */
  function initPageTransition() {
    if (REDUCED_MOTION) return;

    document.addEventListener("click", function (e) {
      var link = e.target.closest("a");
      if (!link) return;

      var href = link.getAttribute("href");
      if (!href) return;

      // 新規タブ・ダウンロード・ページ内アンカー・外部リンク・
      // メール／電話リンク・修飾キー押下時は、通常の遷移に任せる
      if (link.target === "_blank") return;
      if (link.hasAttribute("download")) return;
      if (href.indexOf("#") === 0) return;
      if (
        href.indexOf("mailto:") === 0 ||
        href.indexOf("tel:") === 0
      )
        return;
      if (link.origin && link.origin !== window.location.origin) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;

      e.preventDefault();
      document.documentElement.classList.add("tmc-leaving");
      window.setTimeout(function () {
        window.location.href = href;
      }, 320);
    });
  }


  /* ---------- 9. 初期化 ---------- */
  function init() {
    injectStyles();
    initLoader();
    initScrollReveal();
    initHeaderScroll();
    initCardTilt();
    initHeroParticles();
    initBackToTop();
    initPageTransition();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();