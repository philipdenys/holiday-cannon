import './phone.css';
import type { PhoneInput } from '../systems/PhoneInput';

/** The button in the corner that shows a code to scan. It hides during play. */
export function showPhonePanel(phone: PhoneInput, onClick: () => void) {
  const el = document.createElement('aside');
  el.id = 'phone';
  document.body.append(el);
  let open = false;
  const draw = () => {
    const { on, link, qr } = phone.status;
    if (on) open = false;
    el.innerHTML = on
      ? '<p class="paper small" role="status">iPhone connected</p>'
      : `<button aria-expanded="${open}">${open ? 'Close' : 'Use your iPhone'}</button>${
          open
            ? link
              ? `<div class="code"><img src="${qr}" alt="Code to scan with your iPhone" width="220" height="220">
                <p>Scan this with the camera of an iPhone on the same Wi-Fi. Safari warns about the connection the first time: choose Show Details, then visit this website.</p></div>`
              : '<div class="code"><p>No Wi-Fi connection found. Connect this Mac and start the game again.</p></div>'
            : ''
        }`;
    el.querySelector('button')?.addEventListener('click', () => {
      open = !open;
      onClick();
      draw();
    });
  };
  phone.onStatus = draw;
  draw();
}
