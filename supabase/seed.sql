-- ZEKI · pins iniciales (opcional, ejecutar UNA vez después de 0001_init.sql)
-- Solo usa datos confirmados: bandas favoritas, malabares, viajes y las secciones.
-- Los pins nacen vacíos: se les asocian fotos, videos, audios o textos desde el panel.
insert into public.pins (label, icon, section, x, y, depth, sort_order) values
  ('Viejas Locas', 'vinilo',  'musica',    22, 26, 3, 0),
  ('Rupatrupa',    'casete',  'musica',    78, 24, 2, 1),
  ('Malabares',    'pelotas', 'malabares', 84, 58, 3, 2),
  ('Viajes',       'mochila', 'viajes',    16, 60, 2, 3),
  ('Familia',      'corazon', 'familia',   50, 76, 3, 4),
  ('Infancia',     'camara',  'infancia',  16, 42, 1, 5),
  ('Recuerdos',    'estrella','recuerdos', 50, 12, 1, 6);
