# Backlog - Debt Detox

Lo que ya está hecho se describe en [`README.md`](README.md).

## Funcionalidades

- **Subida de imagen del producto** (M): el campo `product_image` existe y `DebtProductImage.tsx` lo muestra, pero no hay UI para subir la imagen. Los archivos de PocketBase se envían con `FormData`, y las escrituras directas están bloqueadas, así que necesita una ruta propia en `pocketbase/pb_hooks/`.
- **Recordatorios** (L): avisar por correo, push o calendario (ICS) antes de que venza una cuota. El correo necesita SMTP en PocketBase.
- **Liquidación entre participantes** (M): saber quién debe cuánto a quién en las financiaciones compartidas.

## Mejoras técnicas

- **Actualizaciones optimistas** al marcar pagos, sin esperar la respuesta de PocketBase.
- **Tests de los hooks** (`usePayments`, `useDebts`, `useCreateDebt`) con un PocketBase simulado.
- **Zod 4**: la versión 3 tiene un aviso de seguridad que solo se corrige en la 4.
