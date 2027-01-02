(() => {
  const size = () => document.documentElement.style.setProperty('--half-screen', document.documentElement.clientWidth / 2 + 'px');
  size();
  window.addEventListener('resize', size);
})();
