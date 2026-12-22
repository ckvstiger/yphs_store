(function (global) {
  'use strict';

  var Data = global.FinlabData;
  var Storefront = global.FinlabStorefront;
  var Admin = global.FinlabAdmin;

  var currentView = 'store';

  function showToast(message, type) {
    var container = document.getElementById('toastContainer');
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(function () { el.remove(); }, 220);
    }, 2800);
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    var anyOpen = document.querySelector('.modal-backdrop:not(.hidden)');
    if (!anyOpen) document.body.style.overflow = '';
  }

  function setView(view) {
    currentView = view;
    var isAdmin = view === 'admin';
    document.getElementById('storefrontView').classList.toggle('hidden', isAdmin);
    document.getElementById('adminView').classList.toggle('hidden', !isAdmin);
    document.getElementById('storeNav').classList.toggle('hidden', isAdmin);

    var toggleBtn = document.getElementById('toggleViewBtn');
    toggleBtn.classList.toggle('is-admin', isAdmin);
    document.getElementById('toggleViewLabel').textContent = isAdmin ? '返回商店' : '賣家後台';

    if (isAdmin) {
      Admin.renderAll();
    } else {
      Storefront.renderAll();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var state = Data.loadState();

    document.getElementById('footerYear').textContent = String(new Date().getFullYear());

    var sharedHooks = {
      toast: showToast,
      openModal: openModal,
      closeModal: closeModal,
      switchToAdmin: function () { setView('admin'); },
      onOrderCreated: function () { Admin.renderAll(); },
      onStateMutated: function () { Storefront.renderAll(); }
    };

    Storefront.init(state, sharedHooks);
    Admin.init(state, sharedHooks);

    // Header view switcher
    document.getElementById('toggleViewBtn').addEventListener('click', function () {
      setView(currentView === 'store' ? 'admin' : 'store');
    });
    document.getElementById('backToStoreBtn').addEventListener('click', function () {
      setView('store');
    });
    document.getElementById('brandHomeLink').addEventListener('click', function () {
      if (currentView === 'admin') setView('store');
    });

    // Generic modal close triggers
    document.addEventListener('click', function (e) {
      var closeTrigger = e.target.closest('[data-close-modal]');
      if (closeTrigger) {
        closeModal(closeTrigger.getAttribute('data-close-modal'));
        return;
      }
      if (e.target.classList.contains('modal-backdrop')) {
        closeModal(e.target.id);
      }
    });

    // Escape key closes modals & cart
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(function (m) {
        closeModal(m.id);
      });
      Storefront.closeCart();
    });
  });
})(window);
