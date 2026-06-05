import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, Edit, Trash2, Ban, CheckCircle, Key, Filter,
  ChevronDown, Users, UserCheck, UserX, X, Save, AlertTriangle
} from 'lucide-react';
import { User, UserRole, USER_ROLE_LABELS, ResearchGroup } from '@/types';
import { mockUsers, mockGroups } from '@/data/mockData';
import { cn } from '@/lib/utils';

interface ExtendedUser extends User {
  disabled: boolean;
  avatar: string;
  password?: string;
}

const generateId = (): string => Math.random().toString(36).substring(2, 15);

const initialUsers: ExtendedUser[] = mockUsers.map((user, index) => ({
  ...user,
  disabled: index === 3,
  avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`
}));

interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  researchGroupId: string;
}

const defaultFormData: UserFormData = {
  name: '',
  email: '',
  password: '',
  role: UserRole.RESEARCHER,
  researchGroupId: 'group-1'
};

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<ExtendedUser[]>(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | 'all'>('all');
  const [selectedGroup, setSelectedGroup] = useState<string | 'all'>('all');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ExtendedUser | null>(null);
  const [formData, setFormData] = useState<UserFormData>(defaultFormData);
  const [showRoleFilter, setShowRoleFilter] = useState(false);
  const [showGroupFilter, setShowGroupFilter] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const groups = useMemo(() => mockGroups.filter(g => g.id !== 'admin'), []);

  const roleColors: Record<UserRole, string> = {
    [UserRole.RESEARCHER]: '#06B6D4',
    [UserRole.LEADER]: '#8B5CF6',
    [UserRole.DIRECTOR]: '#3B82F6',
    [UserRole.CHAIR]: '#F59E0B',
    [UserRole.ADMIN]: '#EF4444'
  };

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = selectedRole === 'all' || user.role === selectedRole;
      const matchesGroup = selectedGroup === 'all' || user.researchGroupId === selectedGroup;
      return matchesSearch && matchesRole && matchesGroup;
    });
  }, [users, searchTerm, selectedRole, selectedGroup]);

  const getGroupName = (groupId: string): string => {
    const group = mockGroups.find(g => g.id === groupId);
    return group?.name || '未分配';
  };

  const handleSelectAll = useCallback(() => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredUsers.map(u => u.id)));
    }
  }, [selectedUsers.size, filteredUsers]);

  const handleSelectUser = useCallback((userId: string) => {
    setSelectedUsers(prev => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }, []);

  const handleAddUser = useCallback(() => {
    setEditingUser(null);
    setFormData(defaultFormData);
    setShowAddModal(true);
  }, []);

  const handleEditUser = useCallback((user: ExtendedUser) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      researchGroupId: user.researchGroupId
    });
    setShowAddModal(true);
  }, []);

  const handleSaveUser = useCallback(() => {
    if (!formData.name || !formData.email) return;

    if (editingUser) {
      setUsers(prev => prev.map(u =>
        u.id === editingUser.id
          ? { ...u, ...formData, password: formData.password || u.password }
          : u
      ));
    } else {
      const newUser: ExtendedUser = {
        id: generateId(),
        ...formData,
        disabled: false,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${formData.name}`,
        createdAt: new Date()
      };
      setUsers(prev => [newUser, ...prev]);
    }

    setShowAddModal(false);
    setFormData(defaultFormData);
    setEditingUser(null);
  }, [formData, editingUser]);

  const handleToggleUserStatus = useCallback((userId: string) => {
    setUsers(prev => prev.map(u =>
      u.id === userId ? { ...u, disabled: !u.disabled } : u
    ));
  }, []);

  const handleDeleteUser = useCallback((userId: string) => {
    if (confirm('确定要删除该用户吗？此操作不可恢复。')) {
      setUsers(prev => prev.filter(u => u.id !== userId));
      setSelectedUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  }, []);

  const handleBatchDisable = useCallback(() => {
    if (selectedUsers.size === 0) return;
    setUsers(prev => prev.map(u =>
      selectedUsers.has(u.id) ? { ...u, disabled: true } : u
    ));
  }, [selectedUsers]);

  const handleBatchDelete = useCallback(() => {
    if (selectedUsers.size === 0) return;
    if (confirm(`确定要删除选中的 ${selectedUsers.size} 个用户吗？此操作不可恢复。`)) {
      setUsers(prev => prev.filter(u => !selectedUsers.has(u.id)));
      setSelectedUsers(new Set());
    }
  }, [selectedUsers]);

  const handleResetPassword = useCallback((userId: string) => {
    setResetPasswordUserId(userId);
    setNewPassword('');
    setConfirmPassword('');
    setShowResetPasswordModal(true);
  }, []);

  const handleConfirmResetPassword = useCallback(() => {
    if (newPassword !== confirmPassword) {
      alert('两次输入的密码不一致');
      return;
    }
    if (newPassword.length < 6) {
      alert('密码长度至少为6位');
      return;
    }
    setShowResetPasswordModal(false);
    setResetPasswordUserId(null);
    setNewPassword('');
    setConfirmPassword('');
    alert('密码重置成功');
  }, [newPassword, confirmPassword]);

  const clearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedRole('all');
    setSelectedGroup('all');
    setSelectedUsers(new Set());
  }, []);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold font-display text-gradient">
            用户管理
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            管理系统用户及权限配置
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="chart-container"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="搜索用户名或邮箱..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <button
                onClick={() => { setShowRoleFilter(!showRoleFilter); setShowGroupFilter(false); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-lg
                           text-sm hover:bg-white/5 transition-all duration-200"
              >
                <Filter className="w-4 h-4 text-muted-foreground" />
                <span>角色: {selectedRole === 'all' ? '全部' : USER_ROLE_LABELS[selectedRole]}</span>
                <ChevronDown className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform",
                  showRoleFilter && "rotate-180"
                )} />
              </button>
              <AnimatePresence>
                {showRoleFilter && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -10, height: 0 }}
                    className="absolute top-full left-0 mt-2 z-20 bg-card border border-border rounded-xl p-2 shadow-xl min-w-[160px]"
                  >
                    <button
                      onClick={() => { setSelectedRole('all'); setShowRoleFilter(false); }}
                      className={cn(
                        "w-full px-4 py-2 rounded-lg text-left text-sm transition-all",
                        selectedRole === 'all'
                          ? "bg-primary/20 text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                      )}
                    >
                      全部角色
                    </button>
                    {Object.values(UserRole).map(role => (
                      <button
                        key={role}
                        onClick={() => { setSelectedRole(role); setShowRoleFilter(false); }}
                        className={cn(
                          "w-full px-4 py-2 rounded-lg text-left text-sm transition-all",
                          selectedRole === role
                            ? "bg-primary/20 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        )}
                      >
                        {USER_ROLE_LABELS[role]}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <button
                onClick={() => { setShowGroupFilter(!showGroupFilter); setShowRoleFilter(false); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-lg
                           text-sm hover:bg-white/5 transition-all duration-200"
              >
                <Users className="w-4 h-4 text-muted-foreground" />
                <span>课题组: {selectedGroup === 'all' ? '全部' : getGroupName(selectedGroup)}</span>
                <ChevronDown className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform",
                  showGroupFilter && "rotate-180"
                )} />
              </button>
              <AnimatePresence>
                {showGroupFilter && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -10, height: 0 }}
                    className="absolute top-full left-0 mt-2 z-20 bg-card border border-border rounded-xl p-2 shadow-xl min-w-[200px]"
                  >
                    <button
                      onClick={() => { setSelectedGroup('all'); setShowGroupFilter(false); }}
                      className={cn(
                        "w-full px-4 py-2 rounded-lg text-left text-sm transition-all",
                        selectedGroup === 'all'
                          ? "bg-primary/20 text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                      )}
                    >
                      全部课题组
                    </button>
                    {groups.map(group => (
                      <button
                        key={group.id}
                        onClick={() => { setSelectedGroup(group.id); setShowGroupFilter(false); }}
                        className={cn(
                          "w-full px-4 py-2 rounded-lg text-left text-sm transition-all",
                          selectedGroup === group.id
                            ? "bg-primary/20 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        )}
                      >
                        {group.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={clearFilters}
              className="px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              清除筛选
            </button>

            <button
              onClick={handleAddUser}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white
                         rounded-lg text-sm font-medium transition-all duration-200
                         hover:shadow-glow active:scale-95"
            >
              <Plus className="w-4 h-4" />
              添加用户
            </button>
          </div>
        </div>

        {selectedUsers.size > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            className="flex items-center justify-between p-4 bg-primary/10 border border-primary/30 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span className="text-sm">
                已选中 <span className="font-semibold text-primary">{selectedUsers.size}</span> 个用户
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBatchDisable}
                className="flex items-center gap-2 px-3 py-1.5 bg-warning/20 text-warning
                           rounded-lg text-sm font-medium hover:bg-warning/30 transition-colors"
              >
                <Ban className="w-4 h-4" />
                批量禁用
              </button>
              <button
                onClick={handleBatchDelete}
                className="flex items-center gap-2 px-3 py-1.5 bg-danger/20 text-danger
                           rounded-lg text-sm font-medium hover:bg-danger/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                批量删除
              </button>
            </div>
          </motion.div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 w-12">
                  <input
                    type="checkbox"
                    checked={selectedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-border bg-input text-primary focus:ring-primary"
                  />
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  用户
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  角色
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  所属课题组
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  状态
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  创建时间
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, index) => (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(
                    "border-b border-border/50 transition-colors hover:bg-white/5",
                    user.disabled && "opacity-60"
                  )}
                >
                  <td className="py-4 px-4">
                    <input
                      type="checkbox"
                      checked={selectedUsers.has(user.id)}
                      onChange={() => handleSelectUser(user.id)}
                      className="w-4 h-4 rounded border-border bg-input text-primary focus:ring-primary"
                    />
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-10 h-10 rounded-full border-2 border-border"
                      />
                      <div>
                        <p className="font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: `${roleColors[user.role]}20`,
                        color: roleColors[user.role],
                        border: `1px solid ${roleColors[user.role]}40`
                      }}
                    >
                      {USER_ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-sm">{getGroupName(user.researchGroupId)}</span>
                  </td>
                  <td className="py-4 px-4">
                    {user.disabled ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-danger/20 text-danger border border-danger/30">
                        <UserX className="w-3 h-3" />
                        已禁用
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-success/20 text-success border border-success/30">
                        <UserCheck className="w-3 h-3" />
                        正常
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-sm text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="编辑"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleResetPassword(user.id)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-warning hover:bg-warning/10 transition-colors"
                        title="重置密码"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleUserStatus(user.id)}
                        className={cn(
                          "p-2 rounded-lg transition-colors",
                          user.disabled
                            ? "text-muted-foreground hover:text-success hover:bg-success/10"
                            : "text-muted-foreground hover:text-warning hover:bg-warning/10"
                        )}
                        title={user.disabled ? "启用" : "禁用"}
                      >
                        {user.disabled ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <Users className="w-16 h-16 text-muted-foreground opacity-30 mb-4" />
            <p className="text-muted-foreground">暂无匹配的用户</p>
            <button
              onClick={clearFilters}
              className="mt-2 text-sm text-primary hover:underline"
            >
              清除筛选条件
            </button>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold font-display">
                  {editingUser ? '编辑用户' : '添加用户'}
                </h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    姓名
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入姓名"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    邮箱
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="请输入邮箱"
                    className="input-field"
                  />
                </div>

                {!editingUser && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      密码
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="请输入密码"
                      className="input-field"
                    />
                  </div>
                )}

                {editingUser && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      新密码 <span className="text-muted-foreground text-xs">(留空则不修改)</span>
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="请输入新密码"
                      className="input-field"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    角色
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                    className="input-field"
                  >
                    {Object.values(UserRole).map(role => (
                      <option key={role} value={role}>
                        {USER_ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    所属课题组
                  </label>
                  <select
                    value={formData.researchGroupId}
                    onChange={(e) => setFormData({ ...formData, researchGroupId: e.target.value })}
                    className="input-field"
                  >
                    {mockGroups.map(group => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-6 py-2.5 bg-transparent border border-border rounded-lg
                             text-foreground hover:bg-white/5 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleSaveUser}
                  disabled={!formData.name || !formData.email}
                  className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary/90 text-white
                             rounded-lg font-medium transition-all duration-200 hover:shadow-glow active:scale-95
                             disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  {editingUser ? '保存修改' : '添加用户'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showResetPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowResetPasswordModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold font-display">
                  重置密码
                </h2>
                <button
                  onClick={() => setShowResetPasswordModal(false)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 bg-warning/10 border border-warning/30 rounded-lg mb-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-warning">
                    此操作将重置该用户的登录密码，请确保新密码安全可靠。
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    新密码
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="请输入新密码"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    确认新密码
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="请再次输入新密码"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowResetPasswordModal(false)}
                  className="px-6 py-2.5 bg-transparent border border-border rounded-lg
                             text-foreground hover:bg-white/5 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleConfirmResetPassword}
                  disabled={!newPassword || !confirmPassword}
                  className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary/90 text-white
                             rounded-lg font-medium transition-all duration-200 hover:shadow-glow active:scale-95
                             disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Key className="w-4 h-4" />
                  确认重置
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagement;
