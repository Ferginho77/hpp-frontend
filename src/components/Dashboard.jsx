import React, { useState, useMemo, useEffect } from 'react';
import { GetProducts, CreateProduct, UpdateProduct, DeleteProduct } from '../api/ApiService';

export default function DashboardHPP() {
  const [bahanBaku, setBahanBaku] = useState([]);
  const [inputBahan, setInputBahan] = useState({ ingredientName: '', unit: '', purchasePrice: '' });
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    productName: '',
    totalUnit: '',
    targetMargin: ''
  });
  const [editingId, setEditingId] = useState(null);
  
  // Sugesti bahan untuk mempermudah input (Interaktivitas tinggi)
  const saranBahan = [
    { ingredientName: 'Bahan Utama', unit: 'Pcs', purchasePrice: 50000 },
    { ingredientName: 'Kemasan / Packaging', unit: 'Pcs', purchasePrice: 5000 },
    { ingredientName: 'Biaya Operasional', unit: '-', purchasePrice: 10000 },
    { ingredientName: 'Tenaga Kerja', unit: 'Jam', purchasePrice: 15000 },
    { ingredientName: 'Ongkos Kirim', unit: 'Trip', purchasePrice: 12000 }
  ];

  const fetchProducts = async () => {
     try {
      const data = await GetProducts();
      console.log("Products:", data);
      setProducts(data || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const totalBiayaBahan = useMemo(() => {
    return bahanBaku.reduce((total, item) => total + Number(item.purchasePrice || 0), 0);
  }, [bahanBaku]);

  // Handler input bahan baku
  const handleAddBahan = (e) => {
    e.preventDefault();
    if (inputBahan.ingredientName && Number(inputBahan.purchasePrice) > 0) {
      setBahanBaku([...bahanBaku, { 
        ingredientName: inputBahan.ingredientName, 
        unit: inputBahan.unit || '-', 
        purchasePrice: Number(inputBahan.purchasePrice) 
      }]);
      setInputBahan({ ingredientName: '', unit: '', purchasePrice: '' }); 
    }
  };

  // Hapus satu item bahan baku dari list (Interactive list management)
  const handleRemoveBahan = (indexToRemove) => {
    setBahanBaku(bahanBaku.filter((_, idx) => idx !== indexToRemove));
  };

  // Pilih saran bahan untuk auto-fill
  const handleSelectSaran = (saran) => {
    setInputBahan({ ingredientName: saran.ingredientName, unit: saran.unit, purchasePrice: saran.purchasePrice });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const { productName, totalUnit, targetMargin } = productForm;
    if (!productName || !totalUnit || !targetMargin) {
      alert("Harap lengkapi detail produk dan target margin.");
      return;
    }

    if (totalBiayaBahan === 0 && !editingId) {
      alert("Harap tambahkan minimal satu bahan baku untuk menghitung HPP.");
      return;
    }

    const unit = Number(totalUnit);
    const margin = Number(targetMargin);
    
    let hpp = totalBiayaBahan > 0 ? (totalBiayaBahan / unit) : 0;
    
    if (editingId && totalBiayaBahan === 0) {
       // Kalkulasi HPP lama jika bahan baku tidak diubah saat edit
       const existingProduct = products.find(p => p.id === editingId);
       if (existingProduct) {
         const oldTotalCost = (existingProduct.hppPerUnit || 0) * (existingProduct.totalUnit || 0);
         hpp = oldTotalCost / unit;
       }
    }

    const sellingPrice = hpp + (hpp * margin / 100);

    const payload = {
      productName,
      totalUnit: unit,
      targetMargin: margin,
      hppPerUnit: hpp,
      sellingPrice: sellingPrice,
      ingredients: bahanBaku
    };

    try {
      if (editingId) {
        await UpdateProduct(editingId, payload);
      } else {
        await CreateProduct(payload);
      }
      setProductForm({ productName: '', totalUnit: '', targetMargin: '' });
      setBahanBaku([]);
      setEditingId(null);
      fetchProducts();
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Gagal menyimpan produk.");
    }
  };

  const handleEditProduct = (product) => {
    setProductForm({
      productName: product.productName || '',
      totalUnit: product.totalUnit || '',
      targetMargin: product.targetMargin || ''
    });
    setBahanBaku(product.ingredients || []);
    setEditingId(product.id);
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus produk ini?")) {
      try {
        await DeleteProduct(id);
        fetchProducts();
      } catch (error) {
        console.error("Error deleting product:", error);
        alert("Gagal menghapus produk.");
      }
    }
  };

  // Perhitungan Real-Time untuk Preview Card
  const liveUnit = Number(productForm.totalUnit) || 0;
  const liveMargin = Number(productForm.targetMargin) || 0;
  const liveHpp = liveUnit > 0 ? (totalBiayaBahan / liveUnit) : 0;
  const liveSellingPrice = liveHpp + (liveHpp * liveMargin / 100);
  const liveProfitPerUnit = liveSellingPrice - liveHpp;
  
  // Hitung persentase untuk chart bar horizontal
  const costPercentage = liveSellingPrice > 0 ? (liveHpp / liveSellingPrice) * 100 : 0;
  const profitPercentage = liveSellingPrice > 0 ? (liveProfitPerUnit / liveSellingPrice) * 100 : 0;

  // Fungsi pengkategorian margin produk
  const getMarginBadge = (margin) => {
    const val = Number(margin);
    if (val >= 35) return <span className="custom-badge badge-success"><i className="bi bi-arrow-up-circle-fill me-1"></i> Tinggi ({val}%)</span>;
    if (val >= 15) return <span className="custom-badge badge-primary"><i className="bi bi-check-circle-fill me-1"></i> Standar ({val}%)</span>;
    return <span className="custom-badge text-warning bg-warning bg-opacity-10 border border-warning border-opacity-35"><i className="bi bi-exclamation-triangle-fill me-1"></i> Rendah ({val}%)</span>;
  };

  return (
    <div className="py-4">
      <div className="container-fluid px-3 px-md-4">
        
        {/* HERO / EDUKASI HPP SECTION */}
        <div className="mb-5 fade-in">
          <div className="text-center mb-4 pt-2">
            <h2 className="fw-extrabold text-dark mb-3">Hitung HPP Untuk UMKM Secara Gratis</h2>
            <p className="text-secondary mx-auto" style={{ maxWidth: '750px', lineHeight: '1.7' }}>
              Sebelum menentukan harga jual produk Anda, penting untuk memahami komponen dasar biaya produksi. Pelajari mengapa Harga Pokok Penjualan (HPP) menjadi jantung keberhasilan finansial bisnis skala kecil maupun menengah.
            </p>
          </div>
          
          <div className="row g-4">
            {/* Pengertian HPP */}
            <div className="col-md-4">
              <div className="glass-card p-4 h-100 position-relative overflow-hidden" style={{ borderTop: '4px solid var(--primary)' }}>
                <div className="d-flex align-items-center mb-3">
                  <div className="p-2 rounded me-3 text-primary shadow-sm" style={{ background: 'var(--primary-glow)' }}>
                    <i className="bi bi-info-square-fill fs-4"></i>
                  </div>
                  <h5 className="fw-bold m-0 text-dark">Pengertian HPP</h5>
                </div>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                  Harga Pokok Penjualan (HPP) adalah total keseluruhan biaya langsung yang Anda keluarkan untuk memproduksi suatu barang jadi. Ini tidak hanya mencakup bahan utama, tetapi juga bumbu, kemasan plastik, label, hingga biaya tenaga kerja harian.
                </p>
              </div>
            </div>

            {/* Manfaat HPP */}
            <div className="col-md-4">
              <div className="glass-card p-4 h-100 position-relative overflow-hidden" style={{ borderTop: '4px solid var(--success)' }}>
                <div className="d-flex align-items-center mb-3">
                  <div className="p-2 rounded me-3 text-success shadow-sm" style={{ background: 'var(--success-glow)' }}>
                    <i className="bi bi-graph-up-arrow fs-4"></i>
                  </div>
                  <h5 className="fw-bold m-0 text-dark">Manfaat Menghitung HPP</h5>
                </div>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                  Mengetahui angka pasti HPP melindungi Anda dari jebakan "jual laris tapi tidak ada untung". Ini menjamin margin profit Anda terjaga, memberikan panduan diskon yang aman, serta memastikan harga Anda rasional dan sehat untuk keberlanjutan usaha.
                </p>
              </div>
            </div>

            {/* Cocok untuk UMKM */}
            <div className="col-md-4">
              <div className="glass-card p-4 h-100 position-relative overflow-hidden" style={{ borderTop: '4px solid var(--warning)' }}>
                <div className="d-flex align-items-center mb-3">
                  <div className="p-2 rounded me-3 text-warning shadow-sm" style={{ background: 'var(--warning-glow)' }}>
                    <i className="bi bi-shop fs-4"></i>
                  </div>
                  <h5 className="fw-bold m-0 text-dark">Krusial bagi UMKM</h5>
                </div>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                  Seringkali bisnis rumahan/UMKM mengabaikan modal tenaga sendiri dan biaya minor seperti ongkos bensin. Kalkulator ini melatih UMKM untuk disiplin mencatat segala komponen biaya agar skala bisnis dapat berkembang profesional.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Divider / Transition to Calculator */}
        <div className="d-flex align-items-center mb-5 fade-in">
          <hr className="flex-grow-1 border-secondary opacity-25" />
          <span className="px-4 text-secondary small fw-bold text-uppercase tracking-wider">
            Mulai Hitung & Formulasi Produk Anda
          </span>
          <hr className="flex-grow-1 border-secondary opacity-25" />
        </div>

        {/* Header / Navbar style */}
        <header className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 p-4 glass-card fade-in">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <div className="px-2 py-1 rounded" style={{ background: 'var(--primary-glow)', border: '1px solid var(--primary)' }}>
                <i className="bi bi-calculator-fill text-primary"></i>
              </div>
              <span className="text-secondary small fw-bold text-uppercase tracking-wider">Pricing Engine</span>
            </div>
            <h1 className="h2 fw-extrabold text-dark m-0">HPP Pro Cost Calculator</h1>
            <p className="text-secondary m-0 mt-1 small">Hitung HPP, tentukan margin, dan formulasikan harga jual optimal dengan visualisasi real-time.</p>
          </div>
        </header>

        {/* MAIN LAYOUT */}
        <div className="row g-4">
          
          {/* LEFT SIDEBAR: INPUT FORMS */}
          <div className="col-lg-5 col-xl-4 d-flex flex-column gap-4 fade-in">
            
            {/* CARD 1: FORM DETAIL PRODUK */}
            <div className="glass-card">
              <div className="glass-header d-flex justify-content-between align-items-center">
                <h5 className="m-0 fw-bold text-dark">
                  <i className="bi bi-bag-plus-fill text-primary me-2"></i>
                  {editingId ? "Edit Detail Produk" : "1. Detail Produk"}
                </h5>
                {editingId && (
                  <span className="badge bg-warning text-dark fw-bold">Mode Edit</span>
                )}
              </div>
              <div className="card-body p-4">
                <form onSubmit={handleSaveProduct}>
                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-bold text-uppercase">Nama Produk</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Masukkan nama produk..." 
                      name="productName"
                      value={productForm.productName}
                      onChange={(e) => setProductForm({...productForm, productName: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="row g-3 mb-4">
                    <div className="col-6">
                      <label className="form-label text-secondary small fw-bold text-uppercase">Target Produksi</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          className="form-control" 
                          placeholder="0" 
                          name="totalUnit"
                          value={productForm.totalUnit}
                          onChange={(e) => setProductForm({...productForm, totalUnit: e.target.value})}
                          required
                        />
                        <span className="input-group-text bg-light text-secondary small border-0 border-start-0 border-top border-bottom border-end shadow-sm">Pcs</span>
                      </div>
                    </div>
                    
                    <div className="col-6">
                      <label className="form-label text-secondary small fw-bold text-uppercase">Target Margin</label>
                      <div className="input-group">
                        <input 
                          type="number" 
                          className="form-control" 
                          placeholder="0" 
                          name="targetMargin"
                          value={productForm.targetMargin}
                          onChange={(e) => setProductForm({...productForm, targetMargin: e.target.value})}
                          required
                        />
                        <span className="input-group-text bg-light text-secondary small border-0 border-start-0 border-top border-bottom border-end shadow-sm">%</span>
                      </div>
                    </div>
                  </div>

                  <button type="submit" className={`btn w-100 py-2.5 ${editingId ? 'btn-grad-success' : 'btn-grad-primary'}`}>
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {editingId ? "Simpan Perubahan" : "Simpan Form Produk"}
                  </button>

                  {editingId && (
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary w-100 mt-2 text-secondary bg-white" 
                      onClick={() => {
                        setEditingId(null);
                        setProductForm({ productName: '', totalUnit: '', targetMargin: '' });
                      }}
                    >
                      Batal Edit
                    </button>
                  )}
                </form>
              </div>
            </div>

            {/* CARD 2: FORM TAMBAH BAHAN BAKU */}
            <div className="glass-card">
              <div className="glass-header">
                <h5 className="m-0 fw-bold text-dark">
                  <i className="bi bi-layers-fill text-info me-2"></i>
                  2. Bahan Baku Produk
                </h5>
              </div>
              <div className="card-body p-4">
                <form onSubmit={handleAddBahan}>
                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-bold text-uppercase">Nama Bahan Baku</label>
                    <input
                      type="text"
                      className="form-control"
                      value={inputBahan.ingredientName}
                      name="ingredient_name"
                      onChange={(e) => setInputBahan({ ...inputBahan, ingredientName: e.target.value })}
                      placeholder="Contoh: Tepung Terigu, Kemasan, Jasa Jahit"
                      required
                    />
                  </div>
                  
                  <div className="mb-3">
                    <label className="form-label text-secondary small fw-bold text-uppercase">Satuan (Unit)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={inputBahan.unit}
                      name="unit"
                      onChange={(e) => setInputBahan({ ...inputBahan, unit: e.target.value })}
                      placeholder="Contoh: Kg, Gram, Liter, Pcs"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label text-secondary small fw-bold text-uppercase">Biaya / Harga Bahan</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-secondary border-0 border-end-0 border-top border-bottom border-start shadow-sm">Rp</span>
                      <input
                        type="number"
                        className="form-control"
                        value={inputBahan.purchasePrice}
                        name="purchase_price"
                        onChange={(e) => setInputBahan({ ...inputBahan, purchasePrice: e.target.value })}
                        placeholder="0"
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-info w-100 text-white fw-bold py-2.5 shadow-sm" style={{ background: 'var(--info-gradient)', border: 'none' }}>
                    <i className="bi bi-plus-circle-fill me-2"></i>
                    Tambahkan Bahan
                  </button>
                </form>

                {/* Quick Sugestion list for interactivity */}
                <div className="mt-4 pt-3 border-top border-light">
                  <span className="text-secondary small fw-bold text-uppercase d-block mb-2">Input Cepat (Klik):</span>
                  <div className="d-flex flex-wrap gap-2">
                    {saranBahan.map((saran, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="btn btn-sm btn-light text-secondary border rounded-pill py-1 px-2.5 small"
                        style={{ fontSize: '0.78rem', background: '#f8fafc' }}
                        onClick={() => handleSelectSaran(saran)}
                      >
                        + {saran.ingredientName}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* RIGHT VIEWPORT: LIVE VISUAL PREVIEW & DATA */}
          <div className="col-lg-7 col-xl-8 d-flex flex-column gap-4 fade-in">
            
            {/* LIVE PREVIEW ENGINE CARD (Interactive Visual Card) */}
            <div className="preview-card p-4">
              <div className="preview-glow-glow"></div>
              
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 pb-3 border-bottom border-light mb-4">
                <div>
                  <span className="text-primary small fw-bold text-uppercase tracking-wider">Live Pricing Calculation</span>
                  <h4 className="fw-extrabold text-dark m-0 mt-1">
                    {productForm.productName || "Draft Produk Baru"}
                  </h4>
                </div>
                <div className="text-end">
                  <span className="text-secondary small d-block">Target Unit</span>
                  <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-1.5 fs-6 border border-primary border-opacity-25 rounded">
                    <i className="bi bi-box-fill me-2"></i>
                    {liveUnit.toLocaleString('id-ID')} Pcs
                  </span>
                </div>
              </div>

              <div className="row g-4">
                {/* Cost stats */}
                <div className="col-md-6 border-end border-light">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-secondary">Total Biaya Bahan Baku:</span>
                    <span className="fw-bold text-dark fs-5">Rp {totalBiayaBahan.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-secondary">HPP Per Unit (HPP/Unit):</span>
                    <span className="fw-extrabold text-info fs-5">Rp {Math.round(liveHpp).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-secondary">Margin Keuntungan ({liveMargin}%):</span>
                    <span className="fw-bold text-success fs-5">Rp {Math.round(liveProfitPerUnit).toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Final calculated price */}
                <div className="col-md-6 d-flex flex-column justify-content-center align-items-md-end text-md-end">
                  <span className="text-secondary small fw-bold text-uppercase tracking-wider">Rekomendasi Harga Jual</span>
                  <span className="fs-1 fw-black text-transparent bg-clip-text bg-gradient-to-r" style={{
                    backgroundImage: 'linear-gradient(90deg, #10b981, #059669)',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    fontWeight: 900
                  }}>
                    Rp {Math.round(liveSellingPrice).toLocaleString('id-ID')}
                  </span>
                  <span className="text-muted small mt-1">Estimasi Omzet: Rp {Math.round(liveSellingPrice * liveUnit).toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Dynamic Visual Graph (Cost vs Profit breakdown) */}
              <div className="mt-4 pt-3 border-top border-light">
                <div className="d-flex justify-content-between align-items-center mb-2 small text-secondary">
                  <span>Struktur Harga Jual (Breakdown):</span>
                  <span>Cost: {costPercentage.toFixed(1)}% | Profit: {profitPercentage.toFixed(1)}%</span>
                </div>
                {liveSellingPrice > 0 ? (
                  <div className="progress shadow-sm" style={{ height: '24px', borderRadius: '12px', background: '#f1f5f9', overflow: 'hidden' }}>
                    <div 
                      className="progress-bar" 
                      role="progressbar" 
                      style={{ 
                        width: `${costPercentage}%`, 
                        background: 'var(--primary-gradient)',
                        transition: 'width 0.4s ease-in-out'
                      }}
                      aria-valuenow={costPercentage} 
                      aria-valuemin="0" 
                      aria-valuemax="100"
                    >
                      Cost (HPP)
                    </div>
                    <div 
                      className="progress-bar" 
                      role="progressbar" 
                      style={{ 
                        width: `${profitPercentage}%`, 
                        background: 'var(--success-gradient)',
                        transition: 'width 0.4s ease-in-out'
                      }}
                      aria-valuenow={profitPercentage} 
                      aria-valuemin="0" 
                      aria-valuemax="100"
                    >
                      Margin (Profit)
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2 bg-light rounded border border-dashed border-secondary border-opacity-25 text-secondary small">
                    Masukkan detail produk & bahan baku untuk memvisualisasikan struktur harga.
                  </div>
                )}
              </div>
            </div>

            {/* LIST BAHAN BAKU DITAMBAHKAN */}
            <div className="glass-card">
              <div className="glass-header d-flex justify-content-between align-items-center">
                <h5 className="m-0 fw-bold text-dark">
                  <i className="bi bi-card-checklist text-info me-2"></i>
                  List Bahan Baku Tersimpan
                </h5>
                <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25">
                  {bahanBaku.length} Item Ditambahkan
                </span>
              </div>
              <div className="card-body p-4">
                <div className="bg-light border rounded p-3 mb-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {bahanBaku.length === 0 ? (
                    <div className="text-center py-4">
                      <i className="bi bi-inbox text-secondary fs-2 d-block mb-2"></i>
                      <p className="text-secondary small fst-italic">Belum ada bahan baku yang diinput. Gunakan form di sebelah kiri.</p>
                    </div>
                  ) : (
                    <div className="d-flex flex-wrap gap-2">
                      {bahanBaku.map((item, index) => (
                        <div key={index} className="item-badge-pill fade-in shadow-sm">
                          <span className="text-dark fw-medium">{item.ingredientName} {item.unit && item.unit !== '-' ? `(${item.unit})` : ''}</span>
                          <span className="text-info fw-bold">Rp {Number(item.purchasePrice).toLocaleString('id-ID')}</span>
                          <span 
                            className="item-badge-remove" 
                            title="Hapus bahan"
                            onClick={() => handleRemoveBahan(index)}
                          >
                            <i className="bi bi-x-circle-fill"></i>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="d-flex justify-content-between align-items-center p-3 rounded" style={{ background: 'var(--primary-glow)', border: '1px solid rgba(79, 70, 229, 0.2)' }}>
                  <span className="fw-semibold text-primary">Total Biaya Bahan Baku:</span>
                  <span className="fs-4 fw-black text-primary">
                    Rp {totalBiayaBahan.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* RIWAYAT PRODUK TERSIMPAN */}
            <div className="glass-card">
              <div className="glass-header">
                <h5 className="m-0 fw-bold text-dark">
                  <i className="bi bi-clock-history text-warning me-2"></i>
                  Riwayat Produk Tersimpan ({products.length})
                </h5>
              </div>
              <div className="card-body p-4">
                <div className="table-responsive">
                  {products.length === 0 ? (
                    <div className="text-center py-5">
                      <i className="bi bi-database-slash text-secondary fs-1 d-block mb-3"></i>
                      <p className="text-secondary">Belum ada produk yang disimpan di database.</p>
                    </div>
                  ) : (
                    <table className="table custom-table align-middle">
                      <thead>
                        <tr>
                          <th style={{ width: '50px' }}>No.</th>
                          <th>Nama Produk</th>
                          <th>Total Unit</th>
                          <th>Target Margin</th>
                          <th>HPP Per Unit</th>
                          <th>Harga Jual</th>
                          <th className="text-end">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product, index) => (
                          <tr key={product.id || index} className="fade-in">
                            <td className="text-secondary">{index + 1}</td>
                            <td>
                              <span className="fw-bold text-dark">{product.productName}</span>
                            </td>
                            <td>
                              <span className="badge bg-light border text-secondary">
                                {Number(product.totalUnit || 0).toLocaleString('id-ID')} Pcs
                              </span>
                            </td>
                            <td>{getMarginBadge(product.targetMargin || 0)}</td>
                            <td>
                              <span className="text-info fw-semibold">Rp {Math.round(product.hppPerUnit || 0).toLocaleString('id-ID')}</span>
                            </td>
                            <td>
                              <span className="text-success fw-bold">Rp {Math.round(product.sellingPrice || 0).toLocaleString('id-ID')}</span>
                            </td>
                            <td>
                              <div className="d-flex gap-2 justify-content-end">
                                <button 
                                  className="btn btn-sm btn-outline-warning d-flex align-items-center gap-1" 
                                  onClick={() => handleEditProduct(product)}
                                  title="Edit Produk"
                                >
                                  <i className="bi bi-pencil-square"></i>
                                  <span>Edit</span>
                                </button>
                                <button 
                                  className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1" 
                                  onClick={() => handleDeleteProduct(product.id)}
                                  title="Hapus Produk"
                                >
                                  <i className="bi bi-trash3-fill"></i>
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}