import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Users, Plus, Edit2, Trash2, Shield, X, Check,
    User, Mail, Lock, Eye, EyeOff
} from 'lucide-react';

export default function UsersIndex({ users, roles }) {
    const { flash } = usePage().props;
    const [showModal, setShowModal] = useState(false);
    const [editUser, setEditUser]   = useState(null);
    const [showPw, setShowPw]       = useState(false);

    const form = useForm({ name: '', email: '', password: '', role_id: '' });

    const openCreate = () => {
        form.reset();
        setEditUser(null);
        setShowModal(true);
    };

    const openEdit = (user) => {
        setEditUser(user);
        form.setData({ name: user.name, email: user.email, password: '', role_id: user.role_id });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editUser) {
            form.put(`/users/${editUser.id}`, {
                onSuccess: () => { setShowModal(false); form.reset(); },
            });
        } else {
            form.post('/users', {
                onSuccess: () => { setShowModal(false); form.reset(); },
            });
        }
    };

    const handleDelete = (user) => {
        if (confirm(`Hapus user "${user.name}"?`)) {
            router.delete(`/users/${user.id}`);
        }
    };

    const roleColors = {
        Admin: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
        Kasir: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    };

    return (
        <AuthenticatedLayout title="Manajemen User">
            <Head title="Users" />

            {flash?.success && (
                <div className="mb-4 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                    <Check size={16} /> {flash.success}
                </div>
            )}

            <div className="flex justify-end mb-6">
                <button onClick={openCreate}
                    className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-colors shadow-lg shadow-violet-600/20">
                    <Plus size={15} /> Tambah User
                </button>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Nama</th>
                            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Email</th>
                            <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Role</th>
                            <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users?.length > 0 ? users.map(user => (
                            <tr key={user.id} className="border-b border-gray-200 dark:border-gray-800/50 hover:bg-gray-50 dark:bg-gray-800/30 transition-colors">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center flex-shrink-0">
                                            <User size={14} className="text-gray-900 dark:text-white" />
                                        </div>
                                        <span className="text-gray-900 dark:text-white font-medium">{user.name}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{user.email}</td>
                                <td className="px-4 py-3">
                                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${roleColors[user.role?.name] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-400 dark:border-gray-600'}`}>
                                        {user.role?.name ?? '-'}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center justify-center gap-2">
                                        <button onClick={() => openEdit(user)} className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-violet-600 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white transition-all">
                                            <Edit2 size={14} />
                                        </button>
                                        <button onClick={() => handleDelete(user)} className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-red-500 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white transition-all">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={4} className="text-center py-16 text-gray-400 dark:text-gray-500">
                                    <Users size={32} className="mx-auto mb-2 opacity-40" />
                                    Belum ada user
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50 dark:bg-black/70 backdrop-blur-sm" onClick={() => setShowModal(false)} />
                    <div className="relative bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-2xl w-full max-w-md shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                            <h2 className="text-gray-900 dark:text-white font-semibold">{editUser ? 'Edit User' : 'Tambah User Baru'}</h2>
                            <button onClick={() => setShowModal(false)} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Lengkap *</label>
                                <div className="relative">
                                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                                    <input value={form.data.name} onChange={e => form.setData('name', e.target.value)} placeholder="Nama lengkap" required
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-gray-500" />
                                </div>
                                {form.errors.name && <p className="text-red-400 text-xs mt-1">{form.errors.name}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
                                <div className="relative">
                                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                                    <input type="email" value={form.data.email} onChange={e => form.setData('email', e.target.value)} placeholder="email@contoh.com" required
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-gray-500" />
                                </div>
                                {form.errors.email && <p className="text-red-400 text-xs mt-1">{form.errors.email}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Password {editUser ? <span className="text-gray-400 dark:text-gray-500 text-xs">(kosongkan jika tidak ingin mengubah)</span> : '*'}
                                </label>
                                <div className="relative">
                                    <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                                    <input type={showPw ? 'text' : 'password'} value={form.data.password} onChange={e => form.setData('password', e.target.value)}
                                        placeholder="••••••" required={!editUser}
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl pl-9 pr-10 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-gray-500" />
                                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:text-gray-300">
                                        {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                                {form.errors.password && <p className="text-red-400 text-xs mt-1">{form.errors.password}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 flex items-center gap-1"><Shield size={13} /> Role *</label>
                                <select value={form.data.role_id} onChange={e => form.setData('role_id', e.target.value)} required
                                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                                    <option value="">-- Pilih Role --</option>
                                    {roles?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                                {form.errors.role_id && <p className="text-red-400 text-xs mt-1">{form.errors.role_id}</p>}
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium">Batal</button>
                                <button type="submit" disabled={form.processing} className="flex-1 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-gray-900 dark:text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                                    {form.processing ? 'Menyimpan...' : (editUser ? 'Simpan Perubahan' : 'Tambah User')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
