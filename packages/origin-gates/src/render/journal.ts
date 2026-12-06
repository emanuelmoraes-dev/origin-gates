export function showJournal(entries: readonly string[]) {
  const lines = entries.length ? entries : ['Nenhuma descoberta registrada.'];
  const list = document.querySelector<HTMLUListElement>('#journey-notes')!;
  if (lines.length === list.children.length && lines.every((line, index) => line === list.children[index].textContent)) return;
  list.replaceChildren(...lines.map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
}
