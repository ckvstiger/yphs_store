(function (global) {
  'use strict';

  var STORAGE_KEY = 'finlab_ecommerce_state_v1';

  var DEFAULT_PRODUCTS = [
    {
      id: 'prod-blue',
      sku: 'FL-SHK-01',
      name: '深海藍｜3D列印可動鯊魚鑰匙圈',
      category: 'keychain',
      attachment: '白色旋轉扣環款',
      colorName: '深海藍',
      colorHex: '#0066CC',
      price: 149,
      originalPrice: 199,
      stock: 28,
      badge: '熱銷推薦',
      active: true,
      image: 'assets/images/product-blue.jpg',
      specs: {
        material: '環保植物性 PLA',
        size: '魚身約 4.8 × 2.8 cm（含扣環全長約 10.5 cm）',
        weight: '約 14g',
        origin: '台灣 3D 列印製作・手工品檢組裝'
      },
      description: '經典飽和深海藍配色，三段式一體成形可動關節可靈活左右擺動，搭配堅固好按壓的白色旋轉扣環，輕鬆掛在鑰匙、後背包或 AirPods 保護殼上，隨手把玩超療癒。'
    },
    {
      id: 'prod-silver',
      sku: 'FL-SHK-02',
      name: '絲綢銀｜3D列印可動鯊魚鑰匙圈',
      category: 'keychain',
      attachment: '白色旋轉扣環款',
      colorName: '絲綢銀',
      colorHex: '#A6ACB5',
      price: 169,
      originalPrice: 219,
      stock: 18,
      badge: '絲綢金屬光澤',
      active: true,
      image: 'assets/images/product-silver.jpg',
      specs: {
        material: '特選絲綢光澤 Silk PLA',
        size: '魚身約 4.8 × 2.8 cm（含扣環全長約 10.5 cm）',
        weight: '約 15g',
        origin: '台灣 3D 列印製作・手工品檢組裝'
      },
      description: '選用特殊絲綢銀線材高精度列印，不同光線角度下綻放細緻金屬光澤。俐落質感不挑包款與風格，搭配純白旋轉扣環，是科技迷與極簡控的最愛。'
    },
    {
      id: 'prod-yellow',
      sku: 'FL-SHK-03',
      name: '陽光黃｜3D列印可動鯊魚手機吊飾',
      category: 'strap',
      attachment: '銀絲編織吊繩款',
      colorName: '陽光黃',
      colorHex: '#FFD016',
      price: 139,
      originalPrice: 189,
      stock: 35,
      badge: '人氣亮色',
      active: true,
      image: 'assets/images/product-yellow.jpg',
      specs: {
        material: '環保植物性 PLA',
        size: '魚身約 4.8 × 2.8 cm（含銀絲吊繩全長約 11.5 cm）',
        weight: '約 11g',
        origin: '台灣 3D 列印製作・手工品檢組裝'
      },
      description: '元氣滿滿的陽光黃，在包包裡一眼就能找到它！搭配輕盈細緻的銀絲編織吊繩與金屬小龍蝦扣，完美適配手機殼吊飾孔、相機、隨身碟與證件套。'
    },
    {
      id: 'prod-red',
      sku: 'FL-SHK-04',
      name: '珊瑚紅｜3D列印可動鯊魚手機吊飾',
      category: 'strap',
      attachment: '銀絲編織吊繩款',
      colorName: '珊瑚紅',
      colorHex: '#D93829',
      price: 139,
      originalPrice: 189,
      stock: 22,
      badge: '開運限定',
      active: true,
      image: 'assets/images/product-red.jpg',
      specs: {
        material: '環保植物性 PLA',
        size: '魚身約 4.8 × 2.8 cm（含銀絲吊繩全長約 11.5 cm）',
        weight: '約 11g',
        origin: '台灣 3D 列印製作・手工品檢組裝'
      },
      description: '亮眼討喜的珊瑚紅配色，充滿活力與好運氣息，自用與節慶送禮都超合適。輕巧銀絲編織吊繩搭配靈活擺尾魚身，讓你的手機瞬間成為全場焦點。'
    },
    {
      id: 'prod-skyblue',
      sku: 'FL-SHK-05',
      name: '冰川藍｜3D列印可動鯊魚鑰匙圈',
      category: 'keychain',
      attachment: '白色旋轉扣環款',
      colorName: '冰川藍',
      colorHex: '#8CCCEB',
      price: 149,
      originalPrice: 199,
      stock: 30,
      badge: '溫柔人氣色',
      active: true,
      image: 'assets/images/product-skyblue.jpg',
      specs: {
        material: '環保植物性 PLA',
        size: '魚身約 4.8 × 2.8 cm（含扣環全長約 10.5 cm）',
        weight: '約 14g',
        origin: '台灣 3D 列印製作・手工品檢組裝'
      },
      description: '清新溫柔的粉彩冰川藍，配搭純白快拆扣環展現滿滿日系清爽氛圍。霧面細膩觸感加上順暢可動關節，是許多買家包色清單中的第一名。'
    }
  ];

  var DEFAULT_COUPONS = [
    { code: 'WELCOME30', type: 'fixed', value: 30, minSpend: 250, active: true },
    { code: 'SHARK10', type: 'percent', value: 10, minSpend: 399, active: true }
  ];

  var DEFAULT_SETTINGS = {
    storeName: 'FINLAB 鰭感造物',
    announcement: '🎉 歡慶開幕｜全館滿 NT$499 免運・任選 3 件現折 NT$50・輸入折扣碼 WELCOME30 再折 NT$30',
    freeShipThreshold: 499,
    multiBuyQty: 3,
    multiBuyDiscount: 50,
    bundlePrice: 599,
    contactEmail: 'service@finlab-shop.tw',
    contactLine: '@finlab_tw',
    bankInfo: '國泰世華銀行 (013) 帳號：0123-45-678901（戶名：鰭感造物工作室）'
  };

  var DEFAULT_ORDERS = [
    {
      id: 'FL20261221-1024',
      createdAt: '2026-12-21 18:42',
      customerName: '林詩涵',
      phone: '0912-345-678',
      email: 'shihan.lin@example.com',
      shippingMethod: '7-11 超商取貨',
      address: '7-11 敦南門市（台北市大安區）',
      paymentMethod: 'LINE Pay',
      note: '請幫我包裝仔細一點，要送朋友的～',
      items: [
        { id: 'prod-skyblue', name: '冰川藍｜3D列印可動鯊魚鑰匙圈', attachment: '白色旋轉扣環款', price: 149, qty: 2 },
        { id: 'prod-yellow', name: '陽光黃｜3D列印可動鯊魚手機吊飾', attachment: '銀絲編織吊繩款', price: 139, qty: 1 }
      ],
      subtotal: 437,
      multiBuyDiscount: 50,
      couponCode: 'WELCOME30',
      couponDiscount: 30,
      shippingFee: 60,
      total: 417,
      status: '備貨中',
      trackingNumber: ''
    },
    {
      id: 'FL20261222-1089',
      createdAt: '2026-12-22 10:15',
      customerName: '陳柏宇',
      phone: '0988-776-543',
      email: 'boyu.chen@example.com',
      shippingMethod: '全家便利商店取貨',
      address: '全家 逢甲福星店（台中市西屯區）',
      paymentMethod: '信用卡一次付清',
      note: '',
      items: [
        { id: 'bundle-5', name: '【5色全套收藏組】可動鯊魚全系列（5款各1入）', attachment: '扣環3入＋吊繩2入', price: 599, qty: 1, isBundle: true }
      ],
      subtotal: 599,
      multiBuyDiscount: 0,
      couponCode: '',
      couponDiscount: 0,
      shippingFee: 0,
      total: 599,
      status: '已出貨',
      trackingNumber: 'FM992837461TW'
    }
  ];

  var DEFAULT_REVIEWS = [
    {
      stars: 5,
      text: '絲綢銀的實品超美！光線下真的有金屬光澤，關節搖起來超級順暢完全不會卡，掛在背包上同事一直問哪裡買的。',
      author: '張小姐・台北',
      bought: '購入：絲綢銀 扣環款'
    },
    {
      stars: 5,
      text: '直接包了 5 色全套組！陽光黃跟珊瑚紅掛在手機殼上超級可愛又輕巧，剩下的三個扣環分送家人，出貨速度非常快。',
      author: '陳先生・台中',
      bought: '購入：5色全套收藏組'
    },
    {
      stars: 5,
      text: '冰川藍配白色扣環超清新，實品跟照片幾乎無色差！無聊的時候拿在手上晃動魚尾超療癒，準備再回購深海藍。',
      author: '林同學・高雄',
      bought: '購入：冰川藍 扣環款'
    }
  ];

  var DEFAULT_FAQS = [
    {
      q: '3D 列印商品會有接縫或紋路嗎？',
      a: '3D 列印為層層堆疊成形工藝，表面會帶有細緻均勻的列印層紋，這正是 3D 列印獨有的手感特色。每件出貨前皆經人工修整與關節流暢度測試，確保質感優良。'
    },
    {
      q: '下單後多久會出貨？支援哪些寄送方式？',
      a: '架上標示「現貨」之商品皆於 1–2 個工作天內自台灣出貨。支援 7-11 超商取貨（NT$60）、全家店到店（NT$60）與黑貓宅配（NT$100），單筆折後滿免運門檻即享全台免運。'
    },
    {
      q: 'PLA 材質日常保養有什麼需要注意的地方？',
      a: '環保 PLA 材質輕盈堅固，但請避免長時間放置於高溫環境（如烈日曝曬的汽車儀表板、超過 55°C 的熱水），日常若有灰塵可用微濕軟布輕拭即可。'
    },
    {
      q: '可以團購或客製其他顏色、大量企業贈品嗎？',
      a: '歡迎！若需 20 個以上團購、指定色系或活動禮贈品，請透過頁尾官方 LINE 或客服信箱聯繫我們，將提供專屬報價與交期。'
    },
    {
      q: '收到商品若有瑕疵該如何處理？',
      a: '我們提供 7 天鑑賞期與瑕疵免費換新服務。若開箱發現關節損壞或配件故障，請拍照私訊官方 LINE 並提供訂單編號，我們將盡速為您補寄新品。'
    }
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    return {
      products: deepClone(DEFAULT_PRODUCTS),
      coupons: deepClone(DEFAULT_COUPONS),
      settings: deepClone(DEFAULT_SETTINGS),
      orders: deepClone(DEFAULT_ORDERS),
      cart: [],
      appliedCouponCode: ''
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      var parsed = JSON.parse(raw);
      var def = createDefaultState();
      return {
        products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : def.products,
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : def.coupons,
        settings: Object.assign({}, def.settings, parsed.settings || {}),
        orders: Array.isArray(parsed.orders) ? parsed.orders : def.orders,
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        appliedCouponCode: typeof parsed.appliedCouponCode === 'string' ? parsed.appliedCouponCode : ''
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('無法寫入 localStorage：', e);
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(num) {
    return 'NT$ ' + Number(num || 0).toLocaleString('zh-TW');
  }

  function formatDateTime(date) {
    var d = date || new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function generateOrderId() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var rand = Math.floor(1000 + Math.random() * 9000);
    return 'FL' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + rand;
  }

  global.FinlabData = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_REVIEWS: DEFAULT_REVIEWS,
    DEFAULT_FAQS: DEFAULT_FAQS,
    createDefaultState: createDefaultState,
    loadState: loadState,
    saveState: saveState,
    escapeHtml: escapeHtml,
    formatCurrency: formatCurrency,
    formatDateTime: formatDateTime,
    generateOrderId: generateOrderId
  };
})(window);
