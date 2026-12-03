const choices = new Map([
  ['👍', 'Нравится'], ['❤️', 'Сердце'], ['😂', 'Смешно'],
  ['🎉', 'Поздравляю'], ['👀', 'Смотрю'], ['✅', 'Готово']
]);

export function nextDirectReactions(previous = {}, viewerId, emoji) {
  if (!viewerId || !choices.has(emoji)) throw new Error('Неизвестная реакция.');
  const next = { ...previous, [viewerId]: emoji };
  if (previous?.[viewerId] === emoji) delete next[viewerId];
  return next;
}

function reactionButton(emoji, own, count = 0) {
  const name = choices.get(emoji);
  const label = count ? name + ', ' + count : name;
  return '<button type="button" data-direct-reaction="' + emoji + '"'
    + (count ? ' data-direct-reaction-chip' : '')
    + ' aria-pressed="' + (emoji === own) + '" aria-label="' + label + '" title="' + label + '">'
    + emoji + (count ? ' <span>' + count + '</span>' : '') + '</button>';
}

export function directReactionControls(reactions, viewerId) {
  const values = Object.values(reactions || {});
  const own = choices.has(reactions?.[viewerId]) ? reactions[viewerId] : '';
  const chips = [];
  for (const emoji of choices.keys()) {
    const count = values.filter(value => value === emoji).length;
    if (count) chips.push(reactionButton(emoji, own, count));
  }
  const label = own ? 'Изменить реакцию' : 'Добавить реакцию';
  return '<div class="direct-reactions" data-own-reaction="' + own + '">'
    + chips.join('')
    + '<button type="button" data-direct-reaction-toggle aria-expanded="false" aria-label="' + label + '" title="' + label + '">'
    + '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M14 3.4A9 9 0 1 0 20.6 10M8 14a4.5 4.5 0 0 0 8 0M19 2v5m-2.5-2.5h5"/><circle cx="9" cy="10" r=".8"/><circle cx="15" cy="10" r=".8"/></svg>'
    + '</button></div>';
}

// Only the open picker has six extra buttons, even when a search loads the entire history.
export function bindDirectChatReactions(box, { save, onError }) {
  let openRow = null;
  const busy = new Set();
  const toggle = row => row?.querySelector('[data-direct-reaction-toggle]');
  const messageId = row => row?.closest('[data-direct-message-id]')?.dataset.directMessageId;
  const rowFor = id => id ? box.querySelector('[data-direct-message-id="' + CSS.escape(id) + '"] .direct-reactions') : null;

  function close(restoreFocus = false) {
    if (!openRow) return;
    openRow.querySelector('[data-direct-reaction-picker]')?.remove();
    toggle(openRow).setAttribute('aria-expanded', 'false');
    if (restoreFocus) toggle(openRow).focus({ preventScroll: true });
    openRow = null;
  }

  function open(row, reveal = false) {
    close();
    const picker = document.createElement('div');
    picker.className = 'direct-reaction-picker';
    picker.dataset.directReactionPicker = '';
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', 'Выбор реакции');
    picker.innerHTML = [...choices.keys()].map(emoji => reactionButton(emoji, row.dataset.ownReaction)).join('');
    row.append(picker);
    toggle(row).setAttribute('aria-expanded', 'true');
    openRow = row;
    if (reveal) {
      const bounds = box.getBoundingClientRect();
      const top = bounds.top + box.clientTop;
      const bottom = top + box.clientHeight;
      const rect = picker.getBoundingClientRect();
      if (rect.bottom > bottom) box.scrollTop += rect.bottom - bottom + 4;
      else if (rect.top < top) box.scrollTop -= top - rect.top + 4;
    }
  }

  async function click(event) {
    const button = event.target.closest('button');
    const row = button?.closest('.direct-reactions');
    if (!row) return;
    if (button.hasAttribute('data-direct-reaction-toggle')) {
      if (row === openRow) close();
      else open(row, true);
      return;
    }
    const id = messageId(row), emoji = button.dataset.directReaction;
    if (!choices.has(emoji) || busy.has(id)) return;
    busy.add(id);
    row.setAttribute('aria-busy', 'true');
    close(!!button.closest('[data-direct-reaction-picker]'));
    try {
      await save(id, emoji);
    } catch (error) {
      onError(error);
    } finally {
      busy.delete(id);
      rowFor(id)?.removeAttribute('aria-busy');
    }
  }

  function keydown(event) {
    if (openRow && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }
  function outside(event) {
    if (openRow && !openRow.contains(event.target)) close();
  }
  box.addEventListener('click', click);
  box.addEventListener('keydown', keydown);
  document.addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);

  return {
    // Snapshot updates replace the bubbles, including the currently focused button.
    beforeRender() {
      const openId = messageId(openRow);
      const focused = document.activeElement;
      const focusedId = box.contains(focused) && messageId(focused.closest('.direct-reactions'));
      const emoji = focused.dataset?.directReaction;
      const inPicker = !!focused.closest('[data-direct-reaction-picker]');
      openRow = null;
      return () => {
        const row = rowFor(openId);
        if (row) open(row);
        for (const id of busy) rowFor(id)?.setAttribute('aria-busy', 'true');
        const focusRow = rowFor(focusedId);
        if (!focusRow) return;
        const parent = inPicker ? focusRow.querySelector('[data-direct-reaction-picker]') : focusRow;
        const target = emoji && parent?.querySelector('[data-direct-reaction="' + CSS.escape(emoji) + '"]');
        (target || toggle(focusRow)).focus({ preventScroll: true });
      };
    },
    dispose() {
      close();
      box.removeEventListener('click', click);
      box.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    }
  };
}
