/** A message that is not part of the app, such as the email that a real server would have sent. */
export function note(title: string, text: string) {
  const box = document.createElement("div"), close = document.createElement("button"), b = document.createElement("b");
  box.className = "demo-note"; box.setAttribute("role", "status"); b.textContent = title;
  close.textContent = "Cerrar"; close.onclick = () => box.remove(); box.append(b, text, close); document.body.append(box);
}
