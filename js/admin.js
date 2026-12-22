(function (global) {
  'use strict';

  var Data = global.FinlabData;

  var Admin = {
    state: null,
    activeTab: 'orders',
    orderStatusFilter: 'all',
    orderSearch: '',

    init: function (state, hooks) {
      this.state = state;
      this.hooks = hooks || {};
      this.bindEvents();
      this.renderAll();
    },

    bindEvents: function () {
      var self = this;

      // Tabs
      document.querySelector('.admin-tabs').addEventListener('click', function (e) {
        var btn = e.target.closest('.admin-tab');
        if (!btn) return;
        self.switchTab(btn.getAttribute('data-tab'));
      });

      // Order filters
      document.getElementById('adminOrderStatusFilter').addEventListener('change', function (e) {
        self.orderStatusFilter = e.target.value;
        self.renderOrders();
      });

      document.getElementById('adminOrderSearch').addEventListener('input', function (e) {
        self.orderSearch = e.target.value.trim().toLowerCase();
        self.renderOrders();
      });

      // Export CSV
      document.getElementById('exportOrdersCsvBtn').addEventListener('click', function () {
        self.exportOrdersCsv();
      });

      // Export / Import JSON backup
      document.getElementById('exportBackupBtn').addEventListener('click', function () {
        self.exportBackupJson();
      });

      document.getElementById('importBackupInput').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        self.importBackupJson(file);
        e.target.value = '';
      });

      // Add Product button
      document.getElementById('openAddProductBtn').addEventListener('click', function () {
        self.openProductEditor(null);
      });

      // Upload image inside product modal
      document.getElementById('editProdImageFile').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (evt) {
          document.getElementById('editProdImage').value = evt.target.result;
          self.hooks.toast('已載入新圖片，按下「儲存商品」即可生效', 'success');
        };
        reader.readAsDataURL(file);
      });

      // Save Product form
      document.getElementById('editProductForm').addEventListener('submit', function (e) {
        e.preventDefault();
        self.saveProductFromForm();
      });

      // Store Settings form
      document.getElementById('storeSettingsForm').addEventListener('submit', function (e) {
        e.preventDefault();
        self.saveSettingsFromForm();
      });

      // Reset demo data
      document.getElementById('resetDemoDataBtn').addEventListener('click', function () {
        if (!confirm('確定要將商品、訂單與設定重設為預設值嗎？這會清除目前的異動。')) return;
        var fresh = Data.createDefaultState();
        self.state.products = fresh.products;
        self.state.coupons = fresh.coupons;
        self.state.settings = fresh.settings;
        self.state.orders = fresh.orders;
        self.state.cart = [];
        self.state.appliedCouponCode = '';
        Data.saveState(self.state);
        self.renderAll();
        if (self.hooks.onStateMutated) self.hooks.onStateMutated();
        self.hooks.toast('已重設為預設商店資料', 'success');
      });

      // Add coupon form
      document.getElementById('addCouponForm').addEventListener('submit', function (e) {
        e.preventDefault();
        self.addCoupon();
      });
    },

    switchTab: function (tabKey) {
      this.activeTab = tabKey;
      document.querySelectorAll('.admin-tab').forEach(function (t) {
        t.classList.toggle('active', t.getAttribute('data-tab') === tabKey);
      });
      ['orders', 'products', 'marketing'].forEach(function (k) {
        document.getElementById('adminTab-' + k).classList.toggle('hidden', k !== tabKey);
      });
    },

    renderAll: function () {
      this.renderKpis();
      this.renderOrders();
      this.renderProducts();
      this.renderSettingsForm();
      this.renderCoupons();
    },

    renderKpis: function () {
      var validOrders = this.state.orders.filter(function (o) { return o.status !== '已取消'; });
      var revenue = validOrders.reduce(function (sum, o) { return sum + Number(o.total || 0); }, 0);
      var pendingCount = this.state.orders.filter(function (o) {
        return o.status === '待確認' || o.status === '備貨中';
      }).length;
      var lowStockCount = this.state.products.filter(function (p) { return p.active && p.stock <= 5; }).length;
      var totalStock = this.state.products.reduce(function (sum, p) { return sum + Number(p.stock || 0); }, 0);

      document.getElementById('tabOrdersCount').textContent = this.state.orders.length;
      document.getElementById('tabProductsCount').textContent = this.state.products.length;

      document.getElementById('adminKpiGrid').innerHTML = '' +
        '<div class="kpi-card"><div class="kpi-label">累計營業額</div><div class="kpi-value">' + Data.formatCurrency(revenue) + '</div><div class="kpi-sub">不含已取消訂單</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">總訂單數</div><div class="kpi-value">' + this.state.orders.length + ' 筆</div><div class="kpi-sub">有效訂單 ' + validOrders.length + ' 筆</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">待處理 / 備貨中</div><div class="kpi-value" style="color:var(--primary);">' + pendingCount + ' 筆</div><div class="kpi-sub">請盡速安排出貨</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">架上總庫存</div><div class="kpi-value">' + totalStock + ' 件</div><div class="kpi-sub">' + (lowStockCount > 0 ? '⚠️ ' + lowStockCount + ' 款商品低庫存' : '✓ 庫存水位健康') + '</div></div>';
    },

    renderOrders: function () {
      var self = this;
      var body = document.getElementById('adminOrdersBody');
      var list = this.state.orders.slice();

      if (this.orderStatusFilter !== 'all') {
        list = list.filter(function (o) { return o.status === this.orderStatusFilter; }, this);
      }

      if (this.orderSearch) {
        var q = this.orderSearch;
        list = list.filter(function (o) {
          var hay = (o.id + ' ' + o.customerName + ' ' + o.phone + ' ' + o.address + ' ' + (o.trackingNumber || '')).toLowerCase();
          return hay.indexOf(q) !== -1;
        });
      }

      if (!list.length) {
        body.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:36px;color:var(--ink-light);">目前沒有符合條件的訂單</td></tr>';
        return;
      }

      var statuses = ['待確認', '備貨中', '已出貨', '已完成', '已取消'];

      body.innerHTML = list.map(function (o) {
        var itemsHtml = o.items.map(function (it) {
          return '<div>' + Data.escapeHtml(it.name) + ' <strong>×' + it.qty + '</strong></div>';
        }).join('');

        var optionsHtml = statuses.map(function (st) {
          return '<option value="' + st + '"' + (st === o.status ? ' selected' : '') + '>' + st + '</option>';
        }).join('');

        return '' +
          '<tr data-order-id="' + Data.escapeHtml(o.id) + '">' +
            '<td><strong>' + Data.escapeHtml(o.id) + '</strong><div class="muted-note">' + Data.escapeHtml(o.createdAt) + '</div></td>' +
            '<td><strong>' + Data.escapeHtml(o.customerName) + '</strong> · ' + Data.escapeHtml(o.phone) +
              '<div class="muted-note">' + Data.escapeHtml(o.shippingMethod) + '｜' + Data.escapeHtml(o.address) + '</div>' +
              '<div class="muted-note">付款：' + Data.escapeHtml(o.paymentMethod) + (o.note ? '｜備註：' + Data.escapeHtml(o.note) : '') + '</div>' +
            '</td>' +
            '<td style="font-size:0.83rem;">' + itemsHtml + '</td>' +
            '<td><strong>' + Data.formatCurrency(o.total) + '</strong><div class="muted-note">含運 ' + Data.formatCurrency(o.shippingFee) + '</div></td>' +
            '<td><input type="text" class="inline-input" data-field="tracking" placeholder="輸入物流單號" value="' + Data.escapeHtml(o.trackingNumber || '') + '" /></td>' +
            '<td><select class="inline-input" data-field="status">' + optionsHtml + '</select></td>' +
          '</tr>';
      }).join('');

      body.onchange = function (e) {
        var tr = e.target.closest('tr[data-order-id]');
        if (!tr) return;
        var orderId = tr.getAttribute('data-order-id');
        var order = self.state.orders.find(function (x) { return x.id === orderId; });
        if (!order) return;

        var field = e.target.getAttribute('data-field');
        if (field === 'status') {
          order.status = e.target.value;
          Data.saveState(self.state);
          self.renderKpis();
          self.hooks.toast('訂單 ' + orderId + ' 狀態已更新為「' + order.status + '」', 'success');
        } else if (field === 'tracking') {
          order.trackingNumber = e.target.value.trim();
          Data.saveState(self.state);
          self.hooks.toast('已更新物流單號', 'success');
        }
      };
    },

    renderProducts: function () {
      var self = this;
      var body = document.getElementById('adminProductsBody');

      body.innerHTML = this.state.products.map(function (p) {
        return '' +
          '<tr data-prod-id="' + Data.escapeHtml(p.id) + '">' +
            '<td>' +
              '<div class="admin-prod-cell">' +
                '<img src="' + Data.escapeHtml(p.image) + '" alt="' + Data.escapeHtml(p.name) + '" />' +
                '<div>' +
                  '<strong>' + Data.escapeHtml(p.name) + '</strong>' +
                  '<div class="muted-note">' + Data.escapeHtml(p.sku) + ' · <span class="color-dot" style="background:' + Data.escapeHtml(p.colorHex) + ';width:10px;height:10px;vertical-align:middle;"></span> ' + Data.escapeHtml(p.colorName) + '</div>' +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td>' + (p.category === 'keychain' ? '扣環鑰匙圈' : '手機吊繩') + '<div class="muted-note">' + Data.escapeHtml(p.attachment) + '</div></td>' +
            '<td><strong>' + Data.formatCurrency(p.price) + '</strong>' + (p.originalPrice ? '<div class="muted-note">原價 ' + Data.formatCurrency(p.originalPrice) + '</div>' : '') + '</td>' +
            '<td>' +
              '<div class="qty-stepper">' +
                '<button type="button" data-prod-action="stock-minus">−</button>' +
                '<span>' + p.stock + '</span>' +
                '<button type="button" data-prod-action="stock-plus">+</button>' +
              '</div>' +
            '</td>' +
            '<td>' +
              '<button type="button" class="btn btn-sm ' + (p.active ? 'btn-outline' : 'btn-ghost') + '" data-prod-action="toggle-active">' +
                (p.active ? '🟢 上架中' : '⚪ 已下架') +
              '</button>' +
            '</td>' +
            '<td>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-prod-action="edit">編輯</button>' +
                '<button type="button" class="btn btn-ghost btn-sm danger-text" data-prod-action="delete">刪除</button>' +
              '</div>' +
            '</td>' +
          '</tr>';
      }).join('');

      body.onclick = function (e) {
        var tr = e.target.closest('tr[data-prod-id]');
        if (!tr) return;
        var id = tr.getAttribute('data-prod-id');
        var btn = e.target.closest('[data-prod-action]');
        if (!btn) return;
        var action = btn.getAttribute('data-prod-action');
        var prod = self.state.products.find(function (x) { return x.id === id; });
        if (!prod) return;

        if (action === 'stock-minus') {
          prod.stock = Math.max(0, Number(prod.stock) - 1);
          self.commitProductChange();
        } else if (action === 'stock-plus') {
          prod.stock = Number(prod.stock) + 1;
          self.commitProductChange();
        } else if (action === 'toggle-active') {
          prod.active = !prod.active;
          self.commitProductChange();
          self.hooks.toast(prod.name + (prod.active ? ' 已重新上架' : ' 已下架'), 'success');
        } else if (action === 'edit') {
          self.openProductEditor(prod);
        } else if (action === 'delete') {
          if (!confirm('確定要刪除「' + prod.name + '」嗎？')) return;
          self.state.products = self.state.products.filter(function (x) { return x.id !== id; });
          self.commitProductChange();
          self.hooks.toast('已刪除商品', 'success');
        }
      };
    },

    commitProductChange: function () {
      Data.saveState(this.state);
      this.renderKpis();
      this.renderProducts();
      if (this.hooks.onStateMutated) this.hooks.onStateMutated();
    },

    openProductEditor: function (prod) {
      var isNew = !prod;
      document.getElementById('editProductModalTitle').textContent = isNew ? '新增商品' : '編輯商品';
      document.getElementById('editProdId').value = isNew ? '' : prod.id;
      document.getElementById('editProdName').value = isNew ? '' : prod.name;
      document.getElementById('editProdSku').value = isNew ? 'FL-SHK-0' + (this.state.products.length + 1) : prod.sku;
      document.getElementById('editProdCategory').value = isNew ? 'keychain' : prod.category;
      document.getElementById('editProdAttachment').value = isNew ? '白色旋轉扣環款' : prod.attachment;
      document.getElementById('editProdPrice').value = isNew ? 149 : prod.price;
      document.getElementById('editProdOriginalPrice').value = isNew ? 199 : (prod.originalPrice || '');
      document.getElementById('editProdStock').value = isNew ? 20 : prod.stock;
      document.getElementById('editProdColorName').value = isNew ? '' : prod.colorName;
      document.getElementById('editProdColorHex').value = isNew ? '#0066CC' : prod.colorHex;
      document.getElementById('editProdBadge').value = isNew ? '新品上架' : (prod.badge || '');
      document.getElementById('editProdImage').value = isNew ? 'assets/images/product-blue.jpg' : prod.image;
      document.getElementById('editProdDesc').value = isNew ? '' : prod.description;

      this.hooks.openModal('editProductModalBackdrop');
    },

    saveProductFromForm: function () {
      var id = document.getElementById('editProdId').value;
      var payload = {
        name: document.getElementById('editProdName').value.trim(),
        sku: document.getElementById('editProdSku').value.trim(),
        category: document.getElementById('editProdCategory').value,
        attachment: document.getElementById('editProdAttachment').value.trim(),
        price: Number(document.getElementById('editProdPrice').value),
        originalPrice: Number(document.getElementById('editProdOriginalPrice').value) || 0,
        stock: Number(document.getElementById('editProdStock').value),
        colorName: document.getElementById('editProdColorName').value.trim(),
        colorHex: document.getElementById('editProdColorHex').value,
        badge: document.getElementById('editProdBadge').value.trim(),
        image: document.getElementById('editProdImage').value.trim(),
        description: document.getElementById('editProdDesc').value.trim()
      };

      if (id) {
        var prod = this.state.products.find(function (p) { return p.id === id; });
        if (prod) Object.assign(prod, payload);
      } else {
        this.state.products.push(Object.assign({
          id: 'prod-' + Date.now(),
          active: true,
          specs: { material: '環保植物性 PLA', size: '魚身約 4.8 × 2.8 cm', weight: '約 14g', origin: '台灣製作' }
        }, payload));
      }

      this.commitProductChange();
      this.hooks.closeModal('editProductModalBackdrop');
      this.hooks.toast(id ? '商品資訊已更新' : '已新增商品至商店', 'success');
    },

    renderSettingsForm: function () {
      var s = this.state.settings;
      document.getElementById('setStoreName').value = s.storeName;
      document.getElementById('setAnnouncement').value = s.announcement;
      document.getElementById('setFreeShipThreshold').value = s.freeShipThreshold;
      document.getElementById('setMultiBuyDiscount').value = s.multiBuyDiscount;
      document.getElementById('setContactEmail').value = s.contactEmail;
      document.getElementById('setContactLine').value = s.contactLine;
      document.getElementById('setBankInfo').value = s.bankInfo || '';
    },

    saveSettingsFromForm: function () {
      var s = this.state.settings;
      s.storeName = document.getElementById('setStoreName').value.trim();
      s.announcement = document.getElementById('setAnnouncement').value.trim();
      s.freeShipThreshold = Number(document.getElementById('setFreeShipThreshold').value);
      s.multiBuyDiscount = Number(document.getElementById('setMultiBuyDiscount').value);
      s.contactEmail = document.getElementById('setContactEmail').value.trim();
      s.contactLine = document.getElementById('setContactLine').value.trim();
      s.bankInfo = document.getElementById('setBankInfo').value.trim();

      Data.saveState(this.state);
      if (this.hooks.onStateMutated) this.hooks.onStateMutated();
      this.hooks.toast('商店設定已儲存並同步至前台', 'success');
    },

    renderCoupons: function () {
      var self = this;
      var wrap = document.getElementById('adminCouponList');
      if (!this.state.coupons.length) {
        wrap.innerHTML = '<div class="muted-note">尚未建立任何折扣碼。</div>';
        return;
      }

      wrap.innerHTML = this.state.coupons.map(function (c, idx) {
        var desc = c.type === 'percent' ? '打 ' + (100 - c.value) / 10 + ' 折（折 ' + c.value + '%）' : '現折 ' + Data.formatCurrency(c.value);
        return '' +
          '<div class="coupon-row" data-idx="' + idx + '">' +
            '<div>' +
              '<strong>' + Data.escapeHtml(c.code) + '</strong>' +
              '<div class="muted-note">' + desc + '｜低消 ' + Data.formatCurrency(c.minSpend) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-cpn-action="toggle">' + (c.active ? '啟用中' : '已停用') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-sm danger-text" data-cpn-action="delete">刪除</button>' +
            '</div>' +
          '</div>';
      }).join('');

      wrap.onclick = function (e) {
        var row = e.target.closest('.coupon-row');
        if (!row) return;
        var idx = Number(row.getAttribute('data-idx'));
        var btn = e.target.closest('[data-cpn-action]');
        if (!btn) return;
        var act = btn.getAttribute('data-cpn-action');
        if (act === 'toggle') {
          self.state.coupons[idx].active = !self.state.coupons[idx].active;
        } else if (act === 'delete') {
          self.state.coupons.splice(idx, 1);
        }
        Data.saveState(self.state);
        self.renderCoupons();
      };
    },

    addCoupon: function () {
      var code = document.getElementById('newCouponCode').value.trim().toUpperCase();
      var type = document.getElementById('newCouponType').value;
      var value = Number(document.getElementById('newCouponValue').value);
      var minSpend = Number(document.getElementById('newCouponMin').value) || 0;
      if (!code || value <= 0) return;

      if (this.state.coupons.some(function (c) { return c.code.toUpperCase() === code; })) {
        this.hooks.toast('此折扣碼已存在', 'error');
        return;
      }

      this.state.coupons.push({ code: code, type: type, value: value, minSpend: minSpend, active: true });
      Data.saveState(this.state);
      document.getElementById('addCouponForm').reset();
      this.renderCoupons();
      this.hooks.toast('已新增折扣碼 ' + code, 'success');
    },

    exportOrdersCsv: function () {
      var headers = ['訂單編號', '建立時間', '狀態', '收件人', '電話', 'Email', '配送方式', '門市/地址', '付款方式', '訂購品項', '小計', '優惠折抵', '運費', '總金額', '物流單號', '備註'];
      var csvEsc = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };

      var rows = [headers.map(csvEsc).join(',')];
      this.state.orders.forEach(function (o) {
        var itemsStr = o.items.map(function (it) { return it.name + ' x' + it.qty; }).join(' / ');
        var disc = Number(o.multiBuyDiscount || 0) + Number(o.couponDiscount || 0);
        rows.push([
          o.id, o.createdAt, o.status, o.customerName, o.phone, o.email,
          o.shippingMethod, o.address, o.paymentMethod, itemsStr,
          o.subtotal, disc, o.shippingFee, o.total, o.trackingNumber || '', o.note || ''
        ].map(csvEsc).join(','));
      });

      var blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'finlab-orders-' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      this.hooks.toast('已匯出 Excel 相容訂單報表 (CSV)', 'success');
    },

    exportBackupJson: function () {
      var blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'finlab-store-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
      this.hooks.toast('已下載商店完整資料備份', 'success');
    },

    importBackupJson: function (file) {
      var self = this;
      var reader = new FileReader();
      reader.onload = function (evt) {
        try {
          var parsed = JSON.parse(evt.target.result);
          if (!Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
            throw new Error('格式不符');
          }
          self.state.products = parsed.products;
          self.state.orders = parsed.orders;
          self.state.coupons = parsed.coupons || self.state.coupons;
          self.state.settings = Object.assign({}, self.state.settings, parsed.settings || {});
          Data.saveState(self.state);
          self.renderAll();
          if (self.hooks.onStateMutated) self.hooks.onStateMutated();
          self.hooks.toast('備份資料還原成功！', 'success');
        } catch (err) {
          self.hooks.toast('備份檔格式錯誤，無法還原', 'error');
        }
      };
      reader.readAsText(file);
    }
  };

  global.FinlabAdmin = Admin;
})(window);
