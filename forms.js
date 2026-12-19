// Older Android WebViews may not support CSS field-sizing.
if (!CSS.supports('field-sizing', 'content')) {
  const widths = new WeakMap();

  function fitTextarea(field) {
    if (!field.clientWidth) return;
    field.style.height = '0px';
    const borders = field.offsetHeight - field.clientHeight;
    field.style.height = `${field.scrollHeight + borders}px`;
  }

  const sizes = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const width = target.offsetWidth;
      if (widths.get(target) === width) continue;
      widths.set(target, width);
      fitTextarea(target);
    }
  });

  function findTextareas(node, action) {
    if (!(node instanceof Element)) return;
    if (node.matches('textarea')) action(node);
    node.querySelectorAll('textarea').forEach(action);
  }

  document.querySelectorAll('textarea').forEach(field => sizes.observe(field));
  new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => findTextareas(node, field => sizes.unobserve(field)));
      record.addedNodes.forEach(node => findTextareas(node, field => sizes.observe(field)));
    }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('input', event => {
    if (event.target.matches('textarea')) fitTextarea(event.target);
  });
}
