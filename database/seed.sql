insert into admins (username, password_hash)
values ('admin', 'PASTE_BCRYPT_HASH_HERE');

insert into sensors (name, location_name, latitude, longitude,
  mounting_height_cm, advisory_cm, warning_cm, flood_cm, device_key_hash)
values ('Sensor 1', 'Sample Area', 14.5995, 120.9842,
  200, 30, 60, 100,
  encode(sha256(convert_to('CHANGE_THIS_DEVICE_KEY', 'UTF8')), 'hex'));

insert into settings (key, value)
values ('weather', '{"provider": "open-meteo", "refresh_minutes": 15}');