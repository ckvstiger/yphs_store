(function (global) {
  'use strict';

  var Data = global.FinlabData;

  var Storefront = {
    state: null,
    activeCategory: 'all',
    searchQuery: '',
    sortBy: 'featured',
    currentModalProductId: null,
    currentModalQty: 1,

    init: function (state, hooks) {
      this.state = state;
      this.hooks = hooks || {};
      this.bindEvents();
      this.renderAll();
    },

    bindEvents: function () {
      var self = this;

      // Category filter pills
      var filterWrap = document.getElementById('categoryFilters');
      filterWrap.addEventListener('click', function (e) {
        var btn = e.target.closest('.filter-pill');
        if (!btn) return;
        self.activeCategory = btn.getAttribute('data-category');
        self.renderCategoryPills();
        self.renderCatalog();
      });

      // Search & Sort
      document.getElementById('searchInput').addEventListener('input', function (e) {
        self.searchQuery = e.target.value.trim().toLowerCase();
        self.renderCatalog();
      });

      document.getElementById('sortSelect').addEventListener('change', function (e) {
        self.sortBy = e.target.value;
        self.renderCatalog();
      });

      // Bundle CTA
      document.getElementById('addBundleBtn').addEventListener('click', function () {
        self.addBundleToCart();
      });

      // Cart drawer open/close
      document.getElementById('openCartBtn').addEventListener('click', function () {
        self.openCart();
      });
      document.getElementById('closeCartBtn').addEventListener('click', function () {
        self.closeCart();
      });
      document.getElementById('cartBackdrop').addEventListener('click', function () {
        self.closeCart();
      });

      // Coupon apply
      document.getElementById('applyCouponBtn').addEventListener('click', function () {
        self.applyCouponFromInput();
      });
      document.getElementById('cartCouponInput').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          self.applyCouponFromInput();
        }
      });

      // Proceed to checkout
      document.getElementById('proceedCheckoutBtn').addEventListener('click', function () {
        if (!self.state.cart.length) {
          self.hooks.toast('購物車還是空的，先挑選喜歡的吊飾吧！', 'error');
          return;
        }
        self.closeCart();
        self.openCheckoutModal();
      });

      // Shipping & payment radio cards
      document.getElementById('shippingMethodGroup').addEventListener('change', function (e) {
        var cards = document.querySelectorAll('#shippingMethodGroup .radio-card');
        cards.forEach(function (c) { c.classList.remove('active'); });
        var label = e.target.closest('.radio-card');
        if (label) label.classList.add('active');

        var addrLabel = document.getElementById('chkAddressLabel');
        var addrInput = document.getElementById('chkAddress');
        if (e.target.value === 'home') {
          addrLabel.textContent = '完整收件地址 *';
          addrInput.placeholder = '例如：台北市大安區敦化南路一段 100 號 5 樓';
        } else if (e.target.value === 'familymart') {
          addrLabel.textContent = '全家取貨門市名稱 / 店號 *';
          addrInput.placeholder = '例如：全家 逢甲福星店';
        } else {
          addrLabel.textContent = '7-11 取貨門市名稱 / 店號 *';
          addrInput.placeholder = '例如：7-11 敦南門市';
        }
        self.renderCheckoutSummary();
      });

      document.getElementById('paymentMethodGroup').addEventListener('change', function (e) {
        var cards = document.querySelectorAll('#paymentMethodGroup .radio-card');
        cards.forEach(function (c) { c.classList.remove('active'); });
        var label = e.target.closest('.radio-card');
        if (label) label.classList.add('active');
        self.updateBankNotice();
      });

      // Checkout submit
      document.getElementById('checkoutForm').addEventListener('submit', function (e) {
        e.preventDefault();
        self.submitOrder();
      });

      // Order tracking modal
      document.getElementById('openTrackOrderBtn').addEventListener('click', function () {
        self.openTrackModal();
      });
      document.getElementById('footerTrackBtn').addEventListener('click', function () {
        self.openTrackModal();
      });
      document.getElementById('trackOrderForm').addEventListener('submit', function (e) {
        e.preventDefault();
        self.searchOrders();
      });
    },

    renderAll: function () {
      this.renderStoreSettings();
      this.renderCategoryPills();
      this.renderCatalog();
      this.renderBundlePrices();
      this.renderReviews();
      this.renderFaqs();
      this.renderCart();
    },

    renderStoreSettings: function () {
      var s = this.state.settings;
      document.title = s.storeName + '｜3D列印可動海洋吊飾選物店';
      document.getElementById('headerBrandName').textContent = s.storeName;
      document.getElementById('footerBrandName').textContent = s.storeName;
      document.getElementById('footerCopyBrand').textContent = s.storeName;
      document.getElementById('footerEmail').textContent = s.contactEmail;
      document.getElementById('footerLine').textContent = s.contactLine;
      document.getElementById('announcementText').textContent = s.announcement;
    },

    renderBundlePrices: function () {
      var activeProducts = this.state.products.filter(function (p) { return p.active; });
      var originalSum = activeProducts.slice(0, 5).reduce(function (sum, p) { return sum + Number(p.price); }, 0);
      var bundlePrice = Number(this.state.settings.bundlePrice || 599);
      var save = Math.max(0, originalSum - bundlePrice);
      document.getElementById('bundlePriceDisplay').textContent = Data.formatCurrency(bundlePrice);
      document.getElementById('bundleOriginalDisplay').textContent = '原價 ' + Data.formatCurrency(originalSum);
      var saveBadge = document.querySelector('.bundle-price .save-badge');
      if (saveBadge) saveBadge.textContent = '現省 ' + Data.formatCurrency(save);
    },

    renderCategoryPills: function () {
      var active = this.state.products.filter(function (p) { return p.active; });
      var keychainCount = active.filter(function (p) { return p.category === 'keychain'; }).length;
      var strapCount = active.filter(function (p) { return p.category === 'strap'; }).length;

      var pills = [
        { key: 'all', label: '全部商品 (' + active.length + ')' },
        { key: 'keychain', label: '🔑 白色扣環鑰匙圈 (' + keychainCount + ')' },
        { key: 'strap', label: '📱 銀絲手機吊繩 (' + strapCount + ')' }
      ];

      var html = pills.map(function (item) {
        var cls = item.key === this.activeCategory ? 'filter-pill active' : 'filter-pill';
        return '<button type="button" class="' + cls + '" data-category="' + item.key + '">' + item.label + '</button>';
      }, this).join('');

      document.getElementById('categoryFilters').innerHTML = html;
    },

    getFilteredProducts: function () {
      var list = this.state.products.filter(function (p) { return p.active; });

      if (this.activeCategory !== 'all') {
        list = list.filter(function (p) { return p.category === this.activeCategory; }, this);
      }

      if (this.searchQuery) {
        var q = this.searchQuery;
        list = list.filter(function (p) {
          var hay = (p.name + ' ' + p.colorName + ' ' + p.attachment + ' ' + p.description + ' ' + p.sku).toLowerCase();
          return hay.indexOf(q) !== -1;
        });
      }

      var sorted = list.slice();
      if (this.sortBy === 'price-asc') {
        sorted.sort(function (a, b) { return a.price - b.price; });
      } else if (this.sortBy === 'price-desc') {
        sorted.sort(function (a, b) { return b.price - a.price; });
      } else if (this.sortBy === 'stock-desc') {
        sorted.sort(function (a, b) { return b.stock - a.stock; });
      }
      return sorted;
    },

    renderCatalog: function () {
      var self = this;
      var grid = document.getElementById('productGrid');
      var items = this.getFilteredProducts();

      if (!items.length) {
        grid.innerHTML = '<div class="empty-state"><h3>找不到符合條件的商品</h3><p>試著清除搜尋關鍵字或切換商品分類。</p></div>';
        return;
      }

      grid.innerHTML = items.map(function (p) {
        var stockText = p.stock <= 0 ? '已售完' : (p.stock <= 5 ? '僅剩 ' + p.stock + ' 件' : '現貨 ' + p.stock + ' 件');
        var stockClass = p.stock <= 0 ? 'stock-pill out' : (p.stock <= 5 ? 'stock-pill low' : 'stock-pill');
        var badgeHtml = p.badge ? '<span class="badge-tag">' + Data.escapeHtml(p.badge) + '</span>' : '<span></span>';
        var origPriceHtml = p.originalPrice && p.originalPrice > p.price
          ? '<span class="price-original">' + Data.formatCurrency(p.originalPrice) + '</span>'
          : '';

        return '' +
          '<article class="product-card" data-id="' + Data.escapeHtml(p.id) + '">' +
            '<div class="product-media" data-action="detail">' +
              '<img src="' + Data.escapeHtml(p.image) + '" alt="' + Data.escapeHtml(p.name) + '" loading="lazy" />' +
              '<div class="product-badges">' +
                badgeHtml +
                '<span class="badge-tag style-tag">' + Data.escapeHtml(p.attachment) + '</span>' +
              '</div>' +
              (p.stock <= 0 ? '<div class="sold-out-overlay">暫時缺貨</div>' : '') +
            '</div>' +
            '<div class="product-body">' +
              '<div class="product-meta-top">' +
                '<span class="color-chip"><span class="color-dot" style="background:' + Data.escapeHtml(p.colorHex) + '"></span>' + Data.escapeHtml(p.colorName) + '</span>' +
                '<span class="' + stockClass + '">' + stockText + '</span>' +
              '</div>' +
              '<h3 class="product-title" data-action="detail">' + Data.escapeHtml(p.name) + '</h3>' +
              '<p class="product-desc">' + Data.escapeHtml(p.description) + '</p>' +
              '<div class="product-footer">' +
                '<div class="price-group">' +
                  '<span class="price-current">' + Data.formatCurrency(p.price) + '</span>' +
                  origPriceHtml +
                '</div>' +
                '<div class="card-actions">' +
                  '<button type="button" class="btn btn-outline btn-sm" data-action="detail">詳情</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" data-action="add" ' + (p.stock <= 0 ? 'disabled' : '') + '>加入購物車</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</article>';
      }).join('');

      grid.onclick = function (e) {
        var card = e.target.closest('.product-card');
        if (!card) return;
        var id = card.getAttribute('data-id');
        var actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        var action = actionEl.getAttribute('data-action');
        if (action === 'detail') {
          self.openProductModal(id);
        } else if (action === 'add') {
          self.addToCart(id, 1);
        }
      };
    },

    openProductModal: function (productId) {
      var self = this;
      var product = this.state.products.find(function (p) { return p.id === productId; });
      if (!product) return;

      this.currentModalProductId = product.id;
      this.currentModalQty = 1;

      var allActive = this.state.products.filter(function (p) { return p.active; });
      var variantsHtml = allActive.map(function (v) {
        var cls = v.id === product.id ? 'variant-btn active' : 'variant-btn';
        return '<button type="button" class="' + cls + '" data-variant-id="' + Data.escapeHtml(v.id) + '">' +
          '<span class="color-dot" style="background:' + Data.escapeHtml(v.colorHex) + '"></span>' +
          Data.escapeHtml(v.colorName) +
          '</button>';
      }).join('');

      var specs = product.specs || {};
      var modalHtml = '' +
        '<div class="modal-product-image">' +
          '<img src="' + Data.escapeHtml(product.image) + '" alt="' + Data.escapeHtml(product.name) + '" />' +
        '</div>' +
        '<div class="modal-product-info">' +
          '<span class="section-kicker">' + Data.escapeHtml(product.sku) + ' ・ ' + Data.escapeHtml(product.attachment) + '</span>' +
          '<h2 id="modalProductTitle" style="margin:4px 0 10px;font-size:1.45rem;">' + Data.escapeHtml(product.name) + '</h2>' +
          '<div class="price-group" style="margin-bottom:14px;">' +
            '<span class="price-current" style="font-size:1.6rem;">' + Data.formatCurrency(product.price) + '</span>' +
            (product.originalPrice > product.price ? '<span class="price-original">' + Data.formatCurrency(product.originalPrice) + '</span>' : '') +
          '</div>' +
          '<p style="margin:0 0 14px;color:var(--ink-muted);font-size:0.93rem;">' + Data.escapeHtml(product.description) + '</p>' +
          '<div style="font-size:0.84rem;font-weight:700;">快速切換 5 款配色：</div>' +
          '<div class="variant-switcher">' + variantsHtml + '</div>' +
          '<div class="spec-list">' +
            '<div class="spec-row"><span>配件款式</span><strong>' + Data.escapeHtml(product.attachment) + '</strong></div>' +
            '<div class="spec-row"><span>商品材質</span><strong>' + Data.escapeHtml(specs.material || '環保植物性 PLA') + '</strong></div>' +
            '<div class="spec-row"><span>尺寸規格</span><strong>' + Data.escapeHtml(specs.size || '魚身約 4.8 × 2.8 cm') + '</strong></div>' +
            '<div class="spec-row"><span>目前庫存</span><strong>' + (product.stock > 0 ? '現貨 ' + product.stock + ' 件' : '已售完') + '</strong></div>' +
          '</div>' +
          '<div class="modal-buy-row">' +
            '<div class="qty-stepper">' +
              '<button type="button" id="modalQtyMinus">−</button>' +
              '<span id="modalQtyValue">1</span>' +
              '<button type="button" id="modalQtyPlus">+</button>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-block" id="modalAddCartBtn" ' + (product.stock <= 0 ? 'disabled' : '') + '>' +
              (product.stock <= 0 ? '暫時缺貨' : '加入購物車') +
            '</button>' +
          '</div>' +
        '</div>';

      var container = document.getElementById('productModalContent');
      container.innerHTML = modalHtml;

      container.querySelectorAll('.variant-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          self.openProductModal(btn.getAttribute('data-variant-id'));
        });
      });

      document.getElementById('modalQtyMinus').addEventListener('click', function () {
        if (self.currentModalQty > 1) {
          self.currentModalQty--;
          document.getElementById('modalQtyValue').textContent = self.currentModalQty;
        }
      });

      document.getElementById('modalQtyPlus').addEventListener('click', function () {
        if (self.currentModalQty < product.stock) {
          self.currentModalQty++;
          document.getElementById('modalQtyValue').textContent = self.currentModalQty;
        }
      });

      document.getElementById('modalAddCartBtn').addEventListener('click', function () {
        self.addToCart(product.id, self.currentModalQty);
        self.hooks.closeModal('productModalBackdrop');
        self.openCart();
      });

      this.hooks.openModal('productModalBackdrop');
    },

    addToCart: function (productId, qty) {
      var product = this.state.products.find(function (p) { return p.id === productId; });
      if (!product || !product.active) return;

      var existing = this.state.cart.find(function (item) { return item.id === productId; });
      var currentQty = existing ? existing.qty : 0;
      if (currentQty + qty > product.stock) {
        this.hooks.toast('庫存不足！此商品目前僅剩 ' + product.stock + ' 件', 'error');
        return;
      }

      if (existing) {
        existing.qty += qty;
      } else {
        this.state.cart.push({
          id: product.id,
          name: product.name,
          attachment: product.attachment,
          price: Number(product.price),
          image: product.image,
          qty: qty,
          isBundle: false
        });
      }

      Data.saveState(this.state);
      this.renderCart();
      this.hooks.toast('已將「' + product.colorName + '」加入購物車', 'success');
    },

    addBundleToCart: function () {
      var coreProducts = this.state.products.filter(function (p) { return p.active; }).slice(0, 5);
      if (coreProducts.length < 5) {
        this.hooks.toast('目前上架商品不足 5 款，無法加入全套組', 'error');
        return;
      }
      var existing = this.state.cart.find(function (item) { return item.id === 'bundle-5'; });
      var nextBundleQty = (existing ? existing.qty : 0) + 1;
      var outOfStock = coreProducts.find(function (p) { return p.stock < nextBundleQty; });
      if (outOfStock) {
        this.hooks.toast('「' + outOfStock.colorName + '」庫存不足，無法再加購全套組', 'error');
        return;
      }

      var bundlePrice = Number(this.state.settings.bundlePrice || 599);
      if (existing) {
        existing.qty += 1;
        existing.price = bundlePrice;
      } else {
        this.state.cart.push({
          id: 'bundle-5',
          name: '【5色全套收藏組】可動鯊魚全系列（5款各1入）',
          attachment: '扣環3入＋吊繩2入',
          price: bundlePrice,
          image: 'assets/images/product-collection.jpg',
          qty: 1,
          isBundle: true
        });
      }

      Data.saveState(this.state);
      this.renderCart();
      this.openCart();
      this.hooks.toast('已加入「5 色全套收藏組」，享免運優惠！', 'success');
    },

    updateCartQty: function (itemId, delta) {
      var idx = this.state.cart.findIndex(function (item) { return item.id === itemId; });
      if (idx === -1) return;

      var item = this.state.cart[idx];
      var newQty = item.qty + delta;

      if (newQty <= 0) {
        this.state.cart.splice(idx, 1);
      } else {
        if (item.isBundle) {
          var coreProducts = this.state.products.filter(function (p) { return p.active; }).slice(0, 5);
          var minStock = coreProducts.reduce(function (m, p) { return Math.min(m, p.stock); }, 999);
          if (newQty > minStock) {
            this.hooks.toast('部分款式庫存僅剩 ' + minStock + ' 件', 'error');
            return;
          }
        } else {
          var prod = this.state.products.find(function (p) { return p.id === item.id; });
          if (prod && newQty > prod.stock) {
            this.hooks.toast('已達此商品最高庫存（' + prod.stock + ' 件）', 'error');
            return;
          }
        }
        item.qty = newQty;
      }

      Data.saveState(this.state);
      this.renderCart();
    },

    calculateCartTotals: function (shippingBaseFee) {
      var s = this.state.settings;
      var subtotal = 0;
      var singleItemQty = 0;
      var totalCount = 0;

      this.state.cart.forEach(function (item) {
        subtotal += Number(item.price) * Number(item.qty);
        totalCount += Number(item.qty);
        if (!item.isBundle) singleItemQty += Number(item.qty);
      });

      var multiBuyDiscount = 0;
      if (singleItemQty >= Number(s.multiBuyQty || 3)) {
        multiBuyDiscount = Number(s.multiBuyDiscount || 50);
      }

      var couponDiscount = 0;
      var activeCoupon = null;
      if (this.state.appliedCouponCode) {
        var found = this.state.coupons.find(function (c) {
          return c.active && c.code.toUpperCase() === this.state.appliedCouponCode.toUpperCase();
        }, this);
        if (found && subtotal >= Number(found.minSpend || 0)) {
          activeCoupon = found;
          if (found.type === 'percent') {
            couponDiscount = Math.round((subtotal - multiBuyDiscount) * (Number(found.value) / 100));
          } else {
            couponDiscount = Math.min(subtotal - multiBuyDiscount, Number(found.value));
          }
        }
      }

      var merchandiseTotal = Math.max(0, subtotal - multiBuyDiscount - couponDiscount);
      var threshold = Number(s.freeShipThreshold || 499);
      var isFreeShipping = merchandiseTotal >= threshold || merchandiseTotal === 0;
      var shippingFee = isFreeShipping ? 0 : Number(shippingBaseFee || 0);

      return {
        totalCount: totalCount,
        subtotal: subtotal,
        multiBuyDiscount: multiBuyDiscount,
        couponDiscount: couponDiscount,
        activeCoupon: activeCoupon,
        merchandiseTotal: merchandiseTotal,
        freeShipThreshold: threshold,
        remainingForFreeShip: Math.max(0, threshold - merchandiseTotal),
        isFreeShipping: isFreeShipping,
        shippingFee: shippingFee,
        grandTotal: merchandiseTotal + shippingFee
      };
    },

    renderCart: function () {
      var self = this;
      var totals = this.calculateCartTotals(0);

      document.getElementById('cartBadge').textContent = totals.totalCount;
      document.getElementById('cartDrawerCount').textContent = '(' + totals.totalCount + ')';

      // Free shipping progress bar
      var progressText = document.getElementById('shippingProgressText');
      var progressFill = document.getElementById('shippingProgressFill');
      if (totals.merchandiseTotal === 0) {
        progressText.textContent = '全館滿 ' + Data.formatCurrency(totals.freeShipThreshold) + ' 即享免運優惠！';
        progressFill.style.width = '0%';
      } else if (totals.remainingForFreeShip === 0) {
        progressText.textContent = '🎉 恭喜！您的訂單已達免運門檻，全館免運費！';
        progressFill.style.width = '100%';
      } else {
        var pct = Math.min(100, Math.round((totals.merchandiseTotal / totals.freeShipThreshold) * 100));
        progressText.textContent = '再湊 ' + Data.formatCurrency(totals.remainingForFreeShip) + ' 即可享免運優惠！';
        progressFill.style.width = pct + '%';
      }

      var container = document.getElementById('cartItemsContainer');
      if (!this.state.cart.length) {
        container.innerHTML = '' +
          '<div class="cart-empty">' +
            '<div class="empty-emoji">🦈</div>' +
            '<strong>購物車目前是空的</strong>' +
            '<p>快去挑選喜歡的 3D 列印可動小鯊魚吧！</p>' +
          '</div>';
      } else {
        container.innerHTML = this.state.cart.map(function (item) {
          return '' +
            '<div class="cart-item" data-id="' + Data.escapeHtml(item.id) + '">' +
              '<img src="' + Data.escapeHtml(item.image) + '" alt="' + Data.escapeHtml(item.name) + '" />' +
              '<div class="cart-item-info">' +
                '<div class="cart-item-top">' +
                  '<div>' +
                    '<div class="cart-item-title">' + Data.escapeHtml(item.name) + '</div>' +
                    '<div class="cart-item-sub">' + Data.escapeHtml(item.attachment) + '</div>' +
                  '</div>' +
                  '<button type="button" class="remove-item-btn" data-cart-action="remove" title="移除">✕</button>' +
                '</div>' +
                '<div class="cart-item-bottom">' +
                  '<div class="qty-stepper">' +
                    '<button type="button" data-cart-action="minus">−</button>' +
                    '<span>' + item.qty + '</span>' +
                    '<button type="button" data-cart-action="plus">+</button>' +
                  '</div>' +
                  '<strong>' + Data.formatCurrency(item.price * item.qty) + '</strong>' +
                '</div>' +
              '</div>' +
            '</div>';
        }).join('');

        container.onclick = function (e) {
          var row = e.target.closest('.cart-item');
          if (!row) return;
          var id = row.getAttribute('data-id');
          var actBtn = e.target.closest('[data-cart-action]');
          if (!actBtn) return;
          var act = actBtn.getAttribute('data-cart-action');
          if (act === 'minus') self.updateCartQty(id, -1);
          if (act === 'plus') self.updateCartQty(id, 1);
          if (act === 'remove') self.updateCartQty(id, -999);
        };
      }

      // Applied coupon row
      var couponRow = document.getElementById('appliedCouponRow');
      if (totals.activeCoupon) {
        couponRow.classList.remove('hidden');
        couponRow.innerHTML = '<span>已套用折扣碼：' + Data.escapeHtml(totals.activeCoupon.code) + '</span>' +
          '<button type="button" id="removeCouponBtn">移除</button>';
        document.getElementById('removeCouponBtn').addEventListener('click', function () {
          self.state.appliedCouponCode = '';
          Data.saveState(self.state);
          self.renderCart();
        });
      } else {
        couponRow.classList.add('hidden');
      }

      document.getElementById('cartSubtotal').textContent = Data.formatCurrency(totals.subtotal);

      var multiRow = document.getElementById('cartMultiBuyRow');
      if (totals.multiBuyDiscount > 0) {
        multiRow.classList.remove('hidden');
        document.getElementById('cartMultiBuyDiscount').textContent = '-' + Data.formatCurrency(totals.multiBuyDiscount);
      } else {
        multiRow.classList.add('hidden');
      }

      var cpnDiscRow = document.getElementById('cartCouponDiscountRow');
      if (totals.couponDiscount > 0) {
        cpnDiscRow.classList.remove('hidden');
        document.getElementById('cartCouponDiscount').textContent = '-' + Data.formatCurrency(totals.couponDiscount);
      } else {
        cpnDiscRow.classList.add('hidden');
      }

      document.getElementById('cartTotal').textContent = Data.formatCurrency(totals.merchandiseTotal);
    },

    applyCouponFromInput: function () {
      var input = document.getElementById('cartCouponInput');
      var code = input.value.trim().toUpperCase();
      if (!code) return;

      var coupon = this.state.coupons.find(function (c) {
        return c.active && c.code.toUpperCase() === code;
      });
      if (!coupon) {
        this.hooks.toast('找不到此折扣碼或已停用', 'error');
        return;
      }

      var subtotal = this.calculateCartTotals(0).subtotal;
      if (subtotal < Number(coupon.minSpend || 0)) {
        this.hooks.toast('此折扣碼需消費滿 ' + Data.formatCurrency(coupon.minSpend) + ' 才能使用', 'error');
        return;
      }

      this.state.appliedCouponCode = coupon.code.toUpperCase();
      input.value = '';
      Data.saveState(this.state);
      this.renderCart();
      this.hooks.toast('已成功套用折扣碼 ' + coupon.code + '！', 'success');
    },

    openCart: function () {
      document.getElementById('cartBackdrop').classList.remove('hidden');
      document.getElementById('cartDrawer').classList.add('open');
    },

    closeCart: function () {
      document.getElementById('cartBackdrop').classList.add('hidden');
      document.getElementById('cartDrawer').classList.remove('open');
    },

    openCheckoutModal: function () {
      document.getElementById('checkoutStepForm').classList.remove('hidden');
      document.getElementById('checkoutSuccessView').classList.add('hidden');
      this.renderCheckoutSummary();
      this.updateBankNotice();
      this.hooks.openModal('checkoutModalBackdrop');
    },

    getSelectedShipping: function () {
      var checked = document.querySelector('input[name="shippingMethod"]:checked');
      if (!checked) return { code: '711', label: '7-11 超商取貨', baseFee: 60 };
      var map = {
        '711': '7-11 超商取貨',
        'familymart': '全家便利商店取貨',
        'home': '黑貓宅配到府'
      };
      return {
        code: checked.value,
        label: map[checked.value] || checked.value,
        baseFee: Number(checked.getAttribute('data-fee') || 60)
      };
    },

    updateBankNotice: function () {
      var checked = document.querySelector('input[name="paymentMethod"]:checked');
      var notice = document.getElementById('checkoutBankNotice');
      if (checked && checked.value.indexOf('銀行轉帳') !== -1) {
        notice.classList.remove('hidden');
        notice.textContent = '匯款資訊：' + (this.state.settings.bankInfo || '下單後由客服提供匯款帳號');
      } else {
        notice.classList.add('hidden');
      }
    },

    renderCheckoutSummary: function () {
      var ship = this.getSelectedShipping();
      var totals = this.calculateCartTotals(ship.baseFee);

      // Update shipping price labels
      document.querySelectorAll('#shippingMethodGroup .radio-price').forEach(function (el) {
        var base = Number(el.getAttribute('data-base-fee'));
        el.textContent = totals.isFreeShipping ? '免運費' : Data.formatCurrency(base);
      });

      document.getElementById('checkoutItemsList').innerHTML = this.state.cart.map(function (item) {
        return '<div class="checkout-mini-item">' +
          '<span>' + Data.escapeHtml(item.name) + ' × ' + item.qty + '</span>' +
          '<strong>' + Data.formatCurrency(item.price * item.qty) + '</strong>' +
          '</div>';
      }).join('');

      var lines = '' +
        '<div class="summary-line"><span>商品小計</span><span>' + Data.formatCurrency(totals.subtotal) + '</span></div>' +
        (totals.multiBuyDiscount > 0 ? '<div class="summary-line discount-line"><span>多件優惠折抵</span><span>-' + Data.formatCurrency(totals.multiBuyDiscount) + '</span></div>' : '') +
        (totals.couponDiscount > 0 ? '<div class="summary-line discount-line"><span>折扣碼 (' + Data.escapeHtml(totals.activeCoupon.code) + ')</span><span>-' + Data.formatCurrency(totals.couponDiscount) + '</span></div>' : '') +
        '<div class="summary-line"><span>運費（' + Data.escapeHtml(ship.label) + '）</span><span>' + (totals.shippingFee === 0 ? '免運' : Data.formatCurrency(totals.shippingFee)) + '</span></div>' +
        '<div class="summary-line total-line"><span>應付總金額</span><strong>' + Data.formatCurrency(totals.grandTotal) + '</strong></div>';

      document.getElementById('checkoutTotalsBox').innerHTML = lines;
    },

    submitOrder: function () {
      var self = this;
      if (!this.state.cart.length) return;

      var ship = this.getSelectedShipping();
      var totals = this.calculateCartTotals(ship.baseFee);
      var payChecked = document.querySelector('input[name="paymentMethod"]:checked');
      var paymentMethod = payChecked ? payChecked.value : 'LINE Pay';

      // Verify stock before finalizing
      for (var i = 0; i < this.state.cart.length; i++) {
        var cItem = this.state.cart[i];
        if (cItem.isBundle) {
          var core = this.state.products.filter(function (p) { return p.active; }).slice(0, 5);
          for (var j = 0; j < core.length; j++) {
            if (core[j].stock < cItem.qty) {
              this.hooks.toast('「' + core[j].colorName + '」庫存不足，請調整數量', 'error');
              return;
            }
          }
        } else {
          var prod = this.state.products.find(function (p) { return p.id === cItem.id; });
          if (!prod || prod.stock < cItem.qty) {
            this.hooks.toast('「' + cItem.name + '」庫存不足，請調整數量', 'error');
            return;
          }
        }
      }

      // Deduct stock
      this.state.cart.forEach(function (cItem) {
        if (cItem.isBundle) {
          self.state.products.filter(function (p) { return p.active; }).slice(0, 5).forEach(function (p) {
            p.stock = Math.max(0, p.stock - cItem.qty);
          });
        } else {
          var p = self.state.products.find(function (x) { return x.id === cItem.id; });
          if (p) p.stock = Math.max(0, p.stock - cItem.qty);
        }
      });

      var order = {
        id: Data.generateOrderId(),
        createdAt: Data.formatDateTime(new Date()),
        customerName: document.getElementById('chkName').value.trim(),
        phone: document.getElementById('chkPhone').value.trim(),
        email: document.getElementById('chkEmail').value.trim(),
        shippingMethod: ship.label,
        address: document.getElementById('chkAddress').value.trim(),
        paymentMethod: paymentMethod,
        note: document.getElementById('chkNote').value.trim(),
        items: this.state.cart.map(function (it) {
          return { id: it.id, name: it.name, attachment: it.attachment, price: it.price, qty: it.qty, isBundle: !!it.isBundle };
        }),
        subtotal: totals.subtotal,
        multiBuyDiscount: totals.multiBuyDiscount,
        couponCode: totals.activeCoupon ? totals.activeCoupon.code : '',
        couponDiscount: totals.couponDiscount,
        shippingFee: totals.shippingFee,
        total: totals.grandTotal,
        status: '待確認',
        trackingNumber: ''
      };

      this.state.orders.unshift(order);
      this.state.cart = [];
      this.state.appliedCouponCode = '';
      Data.saveState(this.state);

      this.renderCatalog();
      this.renderCart();
      if (this.hooks.onOrderCreated) this.hooks.onOrderCreated(order);

      // Show confirmation view
      document.getElementById('checkoutStepForm').classList.add('hidden');
      var successView = document.getElementById('checkoutSuccessView');
      successView.classList.remove('hidden');
      successView.innerHTML = '' +
        '<div class="success-icon-circle">✓</div>' +
        '<h2>感謝您的訂購！訂單已成功成立</h2>' +
        '<p class="muted-note">您的訂單編號（可隨時於頁首「查訂單」追蹤出貨進度）</p>' +
        '<div class="order-code-pill">' + Data.escapeHtml(order.id) + '</div>' +
        '<div class="success-details-box">' +
          '<div><strong>收件人：</strong>' + Data.escapeHtml(order.customerName) + '（' + Data.escapeHtml(order.phone) + '）</div>' +
          '<div><strong>配送方式：</strong>' + Data.escapeHtml(order.shippingMethod) + ' — ' + Data.escapeHtml(order.address) + '</div>' +
          '<div><strong>付款方式：</strong>' + Data.escapeHtml(order.paymentMethod) + '</div>' +
          (order.paymentMethod.indexOf('銀行轉帳') !== -1 ? '<div style="color:var(--warning);"><strong>匯款帳號：</strong>' + Data.escapeHtml(this.state.settings.bankInfo) + '</div>' : '') +
          '<div><strong>應付總額：</strong><strong style="color:var(--primary);">' + Data.formatCurrency(order.total) + '</strong></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" id="finishOrderBtn">繼續逛逛商店</button>' +
          '<button type="button" class="btn btn-outline" id="gotoAdminAfterOrderBtn">前往賣家後台查看此訂單</button>' +
        '</div>';

      document.getElementById('checkoutForm').reset();
      document.getElementById('finishOrderBtn').addEventListener('click', function () {
        self.hooks.closeModal('checkoutModalBackdrop');
      });
      document.getElementById('gotoAdminAfterOrderBtn').addEventListener('click', function () {
        self.hooks.closeModal('checkoutModalBackdrop');
        if (self.hooks.switchToAdmin) self.hooks.switchToAdmin();
      });

      this.hooks.toast('訂單 ' + order.id + ' 已建立！', 'success');
    },

    openTrackModal: function () {
      document.getElementById('trackQueryInput').value = '';
      document.getElementById('trackOrderResult').innerHTML = '' +
        '<p class="muted-note">提示：您可以輸入最新下單編號，或測試範例編號 <code>FL20261222-1089</code> 查詢。</p>';
      this.hooks.openModal('trackModalBackdrop');
    },

    searchOrders: function () {
      var q = document.getElementById('trackQueryInput').value.trim().toLowerCase();
      var resBox = document.getElementById('trackOrderResult');
      if (!q) return;

      var matches = this.state.orders.filter(function (o) {
        return o.id.toLowerCase().indexOf(q) !== -1 || o.phone.replace(/-/g, '').indexOf(q.replace(/-/g, '')) !== -1;
      });

      if (!matches.length) {
        resBox.innerHTML = '<div class="empty-state" style="padding:28px;">查無符合的訂單，請確認訂單編號或手機號碼是否正確。</div>';
        return;
      }

      resBox.innerHTML = matches.map(function (o) {
        var badgeCls = {
          '待確認': 'status-pending',
          '備貨中': 'status-processing',
          '已出貨': 'status-shipped',
          '已完成': 'status-completed',
          '已取消': 'status-cancelled'
        }[o.status] || 'status-pending';

        var itemsText = o.items.map(function (it) { return it.name + ' ×' + it.qty; }).join('、');
        return '' +
          '<div class="track-card">' +
            '<div class="track-card-head">' +
              '<strong>' + Data.escapeHtml(o.id) + '</strong>' +
              '<span class="status-badge ' + badgeCls + '">' + Data.escapeHtml(o.status) + '</span>' +
            '</div>' +
            '<div style="font-size:0.86rem;color:var(--ink-muted);display:grid;gap:4px;">' +
              '<div>訂購時間：' + Data.escapeHtml(o.createdAt) + '</div>' +
              '<div>訂購商品：' + Data.escapeHtml(itemsText) + '</div>' +
              '<div>配送方式：' + Data.escapeHtml(o.shippingMethod) + '（' + Data.escapeHtml(o.address) + '）</div>' +
              (o.trackingNumber ? '<div><strong>物流單號：' + Data.escapeHtml(o.trackingNumber) + '</strong></div>' : '') +
              '<div>訂單總額：<strong>' + Data.formatCurrency(o.total) + '</strong></div>' +
            '</div>' +
          '</div>';
      }).join('');
    },

    renderReviews: function () {
      document.getElementById('reviewsGrid').innerHTML = Data.DEFAULT_REVIEWS.map(function (r) {
        return '' +
          '<article class="review-card">' +
            '<div class="review-stars">' + '★'.repeat(r.stars) + '</div>' +
            '<p class="review-text">「' + Data.escapeHtml(r.text) + '」</p>' +
            '<div class="review-author">' +
              '<strong>' + Data.escapeHtml(r.author) + '</strong>' +
              '<span>' + Data.escapeHtml(r.bought) + '</span>' +
            '</div>' +
          '</article>';
      }).join('');
    },

    renderFaqs: function () {
      var list = document.getElementById('faqList');
      list.innerHTML = Data.DEFAULT_FAQS.map(function (f, idx) {
        return '' +
          '<div class="faq-item' + (idx === 0 ? ' open' : '') + '">' +
            '<button type="button" class="faq-question">' +
              '<span>' + Data.escapeHtml(f.q) + '</span>' +
              '<span>+</span>' +
            '</button>' +
            '<div class="faq-answer">' + Data.escapeHtml(f.a) + '</div>' +
          '</div>';
      }).join('');

      list.onclick = function (e) {
        var btn = e.target.closest('.faq-question');
        if (!btn) return;
        btn.parentElement.classList.toggle('open');
      };
    }
  };

  global.FinlabStorefront = Storefront;
})(window);
