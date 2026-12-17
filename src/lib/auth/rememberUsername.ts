// Preferencia "recordar usuario" del login. Solo guarda la elección (un booleano):
// el usuario en sí lo recuerda el gestor de contraseñas del navegador mediante
// `autoComplete`, así que nunca se escribe correo, teléfono ni cédula (P-16).

const STORAGE_KEY = 'verygana:remember-username';

export function readRememberUsername(): boolean {
  if (typeof window === 'undefined') return true;

  try {
    // Sin valor guardado, la casilla queda marcada por defecto.
    return window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function writeRememberUsername(value: boolean): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Almacenamiento no disponible (modo privado, cuota): la preferencia no se guarda.
  }
}
