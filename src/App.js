import React, { useState, useEffect, useRef } from 'react';
import { Trash2, Edit2, Plus, Search, X, Phone, Mail, MapPin, Camera, Download, Upload, Heart, Clock, BarChart3, Zap } from 'lucide-react';

export default function ContactManager() {
  const [contacts, setContacts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('card');
  const [successMessage, setSuccessMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [sortOrder, setSortOrder] = useState('asc');
  const [lastBackup, setLastBackup] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    company: '',
    jobTitle: '',
    notes: '',
    category: 'personal',
    photo: '',
    favorite: false,
    birthday: '',
    website: '',
  });

  useEffect(() => {
    const saved = sessionStorage.getItem('contacts');
    if (saved) setContacts(JSON.parse(saved));
    const backup = sessionStorage.getItem('lastBackup');
    if (backup) setLastBackup(new Date(backup).toLocaleString());
  }, []);

  useEffect(() => {
    sessionStorage.setItem('contacts', JSON.stringify(contacts));
    sessionStorage.setItem('lastBackup', new Date().toISOString());
    setLastBackup(new Date().toLocaleString());
  }, [contacts]);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      setShowCamera(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 200);
    } catch (error) {
      alert('Camera access denied. Please enable camera permissions.');
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);
      const imageData = canvasRef.current.toDataURL('image/jpeg');
      setFormData(prev => ({ ...prev, photo: imageData }));
      closeCamera();
      setSuccessMessage('📸 Photo captured successfully!');
    }
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({ ...prev, photo: event.target?.result }));
        setSuccessMessage('🖼️ Photo uploaded successfully!');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddContact = () => {
    if (!formData.firstName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      alert('Please fill in First Name, Email, and Phone');
      return;
    }

    if (editingId) {
      setContacts(contacts.map(c => 
        c.id === editingId ? { ...formData, id: editingId } : c
      ));
      setSuccessMessage('✨ Contact updated successfully!');
      setEditingId(null);
    } else {
      setContacts([...contacts, { ...formData, id: Date.now() }]);
      setSuccessMessage('🎉 Contact added successfully!');
    }

    setFormData({ 
      firstName: '', lastName: '', email: '', phone: '', address: '',
      company: '', jobTitle: '', notes: '', category: 'personal', photo: '', favorite: false,
      birthday: '', website: ''
    });
    setShowForm(false);
  };

  const handleEdit = (contact) => {
    setFormData(contact);
    setEditingId(contact.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    setContacts(contacts.filter(c => c.id !== id));
    setSuccessMessage('🗑️ Contact deleted successfully!');
    setShowDeleteConfirm(null);
  };

  const toggleFavorite = (id) => {
    setContacts(contacts.map(c => 
      c.id === id ? { ...c, favorite: !c.favorite } : c
    ));
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(contacts, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `contacts-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    setSuccessMessage('📥 Contacts exported successfully!');
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target?.result || '[]');
          setContacts([...contacts, ...imported]);
          setSuccessMessage(`📤 ${imported.length} contacts imported!`);
        } catch (err) {
          alert('Invalid file format');
        }
      };
      reader.readAsText(file);
    }
  };

  const getSortedAndFilteredContacts = () => {
    let filtered = contacts.filter(contact => {
      const matchesSearch = 
        contact.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.phone.includes(searchTerm);

      const matchesCategory = filterCategory === 'all' || contact.category === filterCategory;
      const matchesFavorite = !favoritesOnly || contact.favorite;

      return matchesSearch && matchesCategory && matchesFavorite;
    });

    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      } else if (sortBy === 'favorite') {
        comparison = (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return sorted;
  };

  const filteredContacts = getSortedAndFilteredContacts();
  
  const stats = {
    total: contacts.length,
    favorites: contacts.filter(c => c.favorite).length,
    withPhotos: contacts.filter(c => c.photo).length,
    showing: filteredContacts.length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Floating Gradient Orbs */}
        <div className="absolute top-20 left-10 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute top-40 right-10 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20" style={{ animation: 'float 6s ease-in-out infinite 2s' }}></div>
        <div className="absolute -bottom-8 left-20 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20" style={{ animation: 'float 6s ease-in-out infinite 4s' }}></div>
        
        {/* Decorative Grid Background */}
        <svg className="absolute inset-0 w-full h-full opacity-5" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        {/* Floating Icons Background */}
        <div className="absolute top-1/4 left-1/4 text-9xl opacity-10 animate-bounce" style={{ animation: 'float 8s ease-in-out infinite' }}>📇</div>
        <div className="absolute top-1/3 right-1/4 text-8xl opacity-10" style={{ animation: 'float 6s ease-in-out infinite 1s' }}>💼</div>
        <div className="absolute bottom-1/4 left-1/3 text-7xl opacity-10" style={{ animation: 'float 7s ease-in-out infinite 2s' }}>👥</div>
        <div className="absolute bottom-1/3 right-1/3 text-8xl opacity-10" style={{ animation: 'float 9s ease-in-out infinite 3s' }}>📱</div>
      </div>
      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-15px); } }
        @keyframes slide-in { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce-in { 0% { opacity: 0; transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes pulse-glow { 0%, 100% { box-shadow: 0 0 20px rgba(236, 72, 153, 0.5); } 50% { box-shadow: 0 0 40px rgba(236, 72, 153, 0.8); } }
        .float { animation: float 3s ease-in-out infinite; }
        .slide-in { animation: slide-in 0.5s ease-out; }
        .bounce-in { animation: bounce-in 0.6s ease-out; }
        .pulse-glow { animation: pulse-glow 2s infinite; }
      `}</style>

      {successMessage && (
        <div className="fixed top-6 right-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 z-50 bounce-in">
          <Zap size={20} />
          {successMessage}
        </div>
      )}

      {showCamera && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 border-2 border-pink-500 max-w-2xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-white">📸 Camera Capture</h3>
              <button onClick={closeCamera} className="text-white hover:text-pink-300"><X size={28} /></button>
            </div>
            <video ref={videoRef} autoPlay playsInline className="w-full rounded-xl border-4 border-pink-500 pulse-glow mb-4" />
            <canvas ref={canvasRef} className="hidden" />
            <div className="flex gap-3">
              <button onClick={closeCamera} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-bold">Cancel</button>
              <button onClick={capturePhoto} className="flex-1 bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white py-3 rounded-lg font-bold">Capture</button>
            </div>
          </div>
        </div>
      )}

      <div className="relative bg-gradient-to-r from-purple-600 to-pink-500 text-white p-8 border-b-4 border-pink-400">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="slide-in">
              <h1 className="text-5xl font-black mb-2">📇 Contact Pro Max</h1>
              <p className="text-purple-100">Advanced Contact Management System</p>
            </div>
            <div className="hidden lg:flex gap-3">
              <button onClick={() => setShowStats(!showStats)} className="bg-white bg-opacity-20 hover:bg-opacity-40 text-white px-6 py-3 rounded-lg flex items-center gap-2 font-bold transition hover:scale-110"><BarChart3 size={20} /> Analytics</button>
              <label className="cursor-pointer"><input type="file" accept=".json" onChange={handleImport} className="hidden" /><div className="bg-white bg-opacity-20 hover:bg-opacity-40 text-white px-6 py-3 rounded-lg flex items-center gap-2 font-bold cursor-pointer"><Upload size={20} /> Import</div></label>
              <button onClick={handleExport} className="bg-white bg-opacity-20 hover:bg-opacity-40 text-white px-6 py-3 rounded-lg flex items-center gap-2 font-bold"><Download size={20} /> Export</button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {showStats && (
          <div className="grid md:grid-cols-4 gap-4 mb-8 slide-in">
            {[
              { icon: '👥', label: 'Total', value: stats.total, color: 'from-blue-600 to-blue-700' },
              { icon: '❤️', label: 'Favorites', value: stats.favorites, color: 'from-red-600 to-red-700' },
              { icon: '📸', label: 'Photos', value: stats.withPhotos, color: 'from-purple-600 to-purple-700' },
              { icon: '📊', label: 'Showing', value: stats.showing, color: 'from-green-600 to-green-700' }
            ].map((s, i) => (
              <div key={i} className={`bg-gradient-to-br ${s.color} rounded-xl p-4 text-white shadow-lg border-2 border-opacity-50 bounce-in`}>
                <div className="text-3xl mb-2 float">{s.icon}</div>
                <p className="text-xs font-bold opacity-80 mb-1 uppercase">{s.label}</p>
                <p className="text-3xl font-bold">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-4 gap-4 mb-6 slide-in">
          <div className="md:col-span-2">
            <input type="text" placeholder="🔍 Search contacts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full px-4 py-3 bg-slate-800 text-white border-2 border-purple-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
          </div>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="px-4 py-3 bg-slate-800 text-white border-2 border-purple-500 rounded-lg cursor-pointer font-bold">
            <option value="all">All Categories</option>
            <option value="personal">Personal</option>
            <option value="business">Business</option>
            <option value="family">Family</option>
            <option value="friends">Friends</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-4 py-3 bg-slate-800 text-white border-2 border-purple-500 rounded-lg cursor-pointer font-bold">
            <option value="name">Sort by Name</option>
            <option value="favorite">Sort by Favorite</option>
          </select>
        </div>

        <div className="flex gap-3 mb-6 slide-in">
          <button onClick={() => { setShowForm(!showForm); if (editingId) { setEditingId(null); setFormData({ firstName: '', lastName: '', email: '', phone: '', address: '', company: '', jobTitle: '', notes: '', category: 'personal', photo: '', favorite: false, birthday: '', website: '' }); } }} className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-3 px-6 rounded-lg flex items-center gap-2 transition hover:scale-110 shadow-lg border-2 border-pink-300"><Plus size={20} /> {showForm ? 'Cancel' : 'Add Contact'}</button>
          <button onClick={() => setFavoritesOnly(!favoritesOnly)} className={`font-bold py-3 px-6 rounded-lg flex items-center gap-2 transition hover:scale-110 border-2 ${favoritesOnly ? 'bg-red-600 text-white border-red-400' : 'bg-slate-700 text-purple-300 border-purple-500'}`}><Heart size={20} fill={favoritesOnly ? 'currentColor' : 'none'} /> {favoritesOnly ? 'Favorites' : 'All'}</button>
          <button onClick={() => setViewMode(viewMode === 'table' ? 'card' : 'table')} className="ml-auto bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-6 rounded-lg transition hover:scale-110">{viewMode === 'table' ? 'Card View' : 'Table View'}</button>
        </div>

        {showForm && (
          <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-8 mb-6 border-2 border-purple-500 bounce-in">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-bold text-white">{editingId ? 'Edit Contact' : 'Add New Contact'}</h2>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-purple-300 hover:text-white"><X size={28} /></button>
            </div>

            <div className="mb-6">
              <label className="block text-white font-bold mb-3">📷 Contact Photo</label>
              <div className="flex items-center gap-6">
                {formData.photo ? (
                  <div className="relative bounce-in">
                    <img src={formData.photo} alt="Preview" className="w-32 h-32 rounded-2xl object-cover border-4 border-purple-500 shadow-lg" />
                    <button onClick={() => setFormData(prev => ({ ...prev, photo: '' }))} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-2"><X size={20} /></button>
                  </div>
                ) : (
                  <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-5xl">📷</div>
                )}
                <div className="flex flex-col gap-3">
                  <label className="cursor-pointer"><input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" /><div className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold cursor-pointer">Upload Photo</div></label>
                  <button onClick={startCamera} className="bg-pink-600 hover:bg-pink-700 text-white px-6 py-3 rounded-lg font-bold pulse-glow">📸 Capture Photo</button>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-4">
              <input type="text" name="firstName" placeholder="First Name *" value={formData.firstName} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <input type="text" name="lastName" placeholder="Last Name" value={formData.lastName} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <input type="date" name="birthday" value={formData.birthday} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-4">
              <input type="email" name="email" placeholder="Email *" value={formData.email} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <input type="tel" name="phone" placeholder="Phone *" value={formData.phone} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <select name="category" value={formData.category} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg cursor-pointer font-bold"><option value="personal">Personal</option><option value="business">Business</option><option value="family">Family</option><option value="friends">Friends</option></select>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-4">
              <input type="text" name="company" placeholder="Company" value={formData.company} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <input type="text" name="jobTitle" placeholder="Job Title" value={formData.jobTitle} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
              <input type="text" name="address" placeholder="Address" value={formData.address} onChange={handleInputChange} className="p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 font-bold" />
            </div>

            <textarea name="notes" placeholder="Notes" value={formData.notes} onChange={handleInputChange} className="w-full p-3 bg-slate-700 text-white border-2 border-purple-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 mb-4 font-bold" rows="3" />

            <button onClick={handleAddContact} className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-3 rounded-lg border-2 border-green-400">{editingId ? 'Update Contact' : 'Add Contact'}</button>
          </div>
        )}

        {filteredContacts.length === 0 ? (
          <div className="text-center py-16 text-purple-300"><div className="text-6xl mb-4">🔍</div><p className="text-2xl font-bold">{contacts.length === 0 ? 'No contacts yet. Create your first contact!' : 'No contacts match your search.'}</p></div>
        ) : (
          <>
            {viewMode === 'card' ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredContacts.map((contact, idx) => (
                  <div key={contact.id} className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl shadow-xl border-2 border-purple-500 hover:border-pink-500 transition hover:scale-105 overflow-hidden bounce-in" style={{ animationDelay: `${idx * 0.1}s` }}>
                    <div className="relative h-32 bg-gradient-to-r from-purple-500 to-pink-500">
                      {contact.photo && <img src={contact.photo} alt={contact.firstName} className="w-full h-full object-cover" />}
                      <button onClick={() => toggleFavorite(contact.id)} className="absolute top-3 right-3 bg-white bg-opacity-30 p-2 rounded-full"><Heart size={20} fill={contact.favorite ? 'currentColor' : 'none'} color={contact.favorite ? '#ff0000' : '#ffffff'} /></button>
                    </div>
                    <div className="p-5 -mt-12 relative">
                      <div className="flex justify-center mb-3">
                        {contact.photo ? <img src={contact.photo} alt={contact.firstName} className="w-24 h-24 rounded-2xl object-cover border-4 border-slate-700 shadow-lg" /> : <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center text-white text-3xl font-bold border-4 border-slate-700">{contact.firstName.charAt(0)}{contact.lastName.charAt(0)}</div>}
                      </div>
                      <h3 className="text-lg font-bold text-white text-center">{contact.firstName} {contact.lastName}</h3>
                      {contact.jobTitle && <p className="text-sm text-purple-300 text-center italic mb-2">{contact.jobTitle}</p>}
                      <div className="space-y-1 text-sm text-purple-300 border-t border-purple-400 pt-3 mb-3">
                        {contact.company && <div>🏢 {contact.company}</div>}
                        <div className="flex items-center gap-1"><Mail size={14} /> {contact.email}</div>
                        <div className="flex items-center gap-1"><Phone size={14} /> {contact.phone}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleEdit(contact)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-bold"><Edit2 size={14} className="inline mr-1" /> Edit</button>
                        <button onClick={() => setShowDeleteConfirm(contact.id)} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-bold"><Trash2 size={14} className="inline mr-1" /> Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl overflow-hidden border-2 border-purple-500 slide-in">
                <table className="w-full">
                  <thead><tr className="bg-gradient-to-r from-purple-600 to-pink-500"><th className="px-4 py-3 text-left text-white font-bold">Photo</th><th className="px-4 py-3 text-left text-white font-bold">Name</th><th className="px-4 py-3 text-left text-white font-bold">Email</th><th className="px-4 py-3 text-left text-white font-bold">Phone</th><th className="px-4 py-3 text-left text-white font-bold">Company</th><th className="px-4 py-3 text-center text-white font-bold">Actions</th></tr></thead>
                  <tbody>{filteredContacts.map((c, i) => (<tr key={c.id} className={`border-b border-purple-400 hover:bg-purple-600 transition ${i % 2 === 0 ? 'bg-slate-800' : 'bg-slate-700'}`}><td className="px-4 py-3">{c.photo ? <img src={c.photo} alt={c.firstName} className="w-10 h-10 rounded-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">{c.firstName.charAt(0)}</div>}</td><td className="px-4 py-3 text-white font-bold">{c.firstName} {c.lastName}</td><td className="px-4 py-3 text-purple-300">{c.email}</td><td className="px-4 py-3 text-purple-300">{c.phone}</td><td className="px-4 py-3 text-purple-300">{c.company || '—'}</td><td className="px-4 py-3 text-center"><button onClick={() => handleEdit(c)} className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold mr-2">Edit</button><button onClick={() => setShowDeleteConfirm(c.id)} className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold">Delete</button></td></tr>))}</tbody>
                </table>
              </div>
            )}
          </>
        )}

        <div className="mt-8 text-center text-purple-300 font-bold text-sm flex items-center justify-center gap-2">
          <Clock size={16} /> Last saved: {lastBackup}
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-6 border-2 border-purple-500 max-w-sm w-full bounce-in">
            <h3 className="text-2xl font-bold text-white mb-4">⚠️ Delete Contact?</h3>
            <p className="text-purple-300 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(null)} className="flex-1 bg-slate-600 hover:bg-slate-700 text-white py-2 rounded-lg font-bold">Cancel</button>
              <button onClick={() => handleDelete(showDeleteConfirm)} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}