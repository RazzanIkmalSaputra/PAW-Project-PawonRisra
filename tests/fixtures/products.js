const mockProducts = [
  {
    id: 1,
    nama: 'Keripik Singkong Pedas',
    kategori: 'Keripik',
    harga: 10000,
    keunggulan: 'Renyah dengan bumbu balado pedas manis',
    status_stok: 'Tersedia',
    gambar: '/uploads/keripik.jpg',
  },
  {
    id: 2,
    nama: 'Kacang Bawang Gurih',
    kategori: 'Kacang',
    harga: 10000,
    keunggulan: 'Gurih bawang putih asli tanpa pengawet',
    status_stok: 'Tersedia',
    gambar: '/uploads/kacang.jpg',
  },
];

const adminCredentials = {
  valid: { username: 'admin', password: 'risra123' },
  invalid: { username: 'admin', password: 'salahpassword' },
};

module.exports = { mockProducts, adminCredentials };