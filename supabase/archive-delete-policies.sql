-- ------------------------------------------------------------
-- Archivo: políticas RLS para eliminar recuerdos
-- Ejecutar en el SQL Editor de Supabase si hace falta reforzar DELETE.
--
-- La app solo muestra el botón al autor del recuerdo o al administrador.
-- Gero es el único perfil con role = 'admin' y public.is_admin() lo valida
-- contra public.profiles. Si querés atar el permiso puntualmente al email
-- gero2010albornoz@gmail.com, reemplazá public.is_admin() por una consulta
-- contra auth.users que compare auth.uid() con ese email.
-- ------------------------------------------------------------

-- Fila de public.archive_items: autor o admin.
drop policy if exists archive_items_delete on public.archive_items;
create policy archive_items_delete
on public.archive_items for delete
to authenticated
using (author_id = auth.uid() or public.is_admin());

-- Objeto del bucket privado "archive": dueño del archivo o admin.
drop policy if exists archive_storage_delete on storage.objects;
create policy archive_storage_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'archive'
  and (owner::text = auth.uid()::text or public.is_admin())
);
