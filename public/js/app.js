// Starter UI hooks. Business logic and validation must remain server-side.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-confirm]').forEach((el) => {
    el.addEventListener('click', (event) => {
      if (!window.confirm(el.getAttribute('data-confirm') || 'Bạn có chắc chắn?')) event.preventDefault();
    });
  });
});
