# THE-MEN-S-COACH-Blog
「ヒーロー（Hero）」とは、ページを開いたときに最初にユーザーの目に飛び込んでくる、最も重要で目立つメインエリア


プロダクトカード
1枚　.article-product-wrapのまま(中央・単体)
2~3枚　インラインstyle付き.product-grid(中央寄せ・横並び)
4枚以上　.product-gridのまま(4列グリッド・左右目一杯)

インラインstyleのコード例
<div class="product-grid" style="display: flex; justify-content: center; flex-wrap: wrap;">
</div>

レイアウトが崩れないように、CSSファイルは基本的に極力変更しない。


商品を追加するとき、下記プロダクトカードを追加する。
<article class="product-card">
    <div class="thumb">IMAGE</div>
    <div class="cat-tag">カテゴリ</div>
    <h3>アイテム名</h3>
    <div class="price-rows">
        <div class="price-row"><span>楽天</span><span class="amt best num">¥</span></div>
        <div class="price-row"><span>Amazon</span><span class="amt num">¥</span></div>
        <div class="price-row"><span>eBay</span><span class="amt num">$</span></div>
    </div>
    <a href="#" class="card-link">アイテムの詳細を見る →</a>
</article>

記事を追加するとき、下記記事カードを追加する。
<article class="article-item">
    <span class="article-date num">日付/span>
    <h3 class="article-title"><a href="#">タイトル</a></h3>
    <span class="article-cat">カテゴリ</span>
</article>



<!-- あとで他のファイルに移行する -->
CSSの:rootブロック　→ サイト全体のデザインシステム（カラーパレット）を管理するための変数定義
一箇所の修正でサイト全体に反映できるため、管理が楽
①「役割ベースの命名」＝命名規則のセマンティック化（意味論的命名）→書き方はわからないけど、とりあえずあとで編集しやすくするためのもの。
②「ダークモード対応」）→書き方はわからない
③「コントラスト比」＝アクセシビリティの考慮

* {　box-sizing: border-box;　}とは？、またリセットCSSとの違い

box-sizing は「レイアウト計算ルールの統一」
リセットCSSは「ブラウザごとの初期スタイルの削除（標準化）」

→セットで導入すると覚える

html { scroll-behavior: smooth;　}とは？　あえて、画面がすぐに切り替えられないようにする設定、ユーザーのことを考えた設定
