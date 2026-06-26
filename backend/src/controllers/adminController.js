import { User } from '../models/User.js';
import { NocRequest } from '../models/NocRequest.js';
import { AuditLog } from '../models/AuditLog.js';

// @desc    Get platform-wide analytics and numbers
// @route   GET /api/admin/analytics
// @access  Private (Admin Only)
export const getAnalytics = async (req, res) => {
  try {
    const totalRequests = await NocRequest.countDocuments();
    const pendingHospital = await NocRequest.countDocuments({ status: 'Pending_Hospital' });
    const forwardedPolice = await NocRequest.countDocuments({ status: 'Forwarded_Police' });
    const approvedNocs = await NocRequest.countDocuments({ status: 'Approved' });
    const rejectedNocs = await NocRequest.countDocuments({ status: 'Rejected' });
    const bodyReleased = await NocRequest.countDocuments({ status: 'Body_Released' });

    const totalUsers = await User.countDocuments();
    const familyUsers = await User.countDocuments({ role: 'Family' });
    const hospitalUsers = await User.countDocuments({ role: 'Hospital' });
    const policeUsers = await User.countDocuments({ role: 'Police' });

    // Calculate recent activity
    const recentRequests = await NocRequest.find()
      .populate('applicant', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      analytics: {
        nocStats: {
          total: totalRequests,
          pendingHospital,
          forwardedPolice,
          approved: approvedNocs,
          rejected: rejectedNocs,
          bodyReleased,
        },
        userStats: {
          total: totalUsers,
          family: familyUsers,
          hospital: hospitalUsers,
          police: policeUsers,
        },
        recentRequests,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users (with filtering)
// @route   GET /api/admin/users
// @access  Private (Admin Only)
export const getAllUsers = async (req, res) => {
  try {
    let filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create / provision a new staff account (Hospital, Police, Admin)
// @route   POST /api/admin/users
// @access  Private (Admin Only)
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone, hospitalName, policeStation, designation } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'Hospital',
      phone,
      hospitalName,
      policeStation,
      designation,
    });

    res.status(201).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user status (deactivate / reactivate / edit details)
// @route   PUT /api/admin/users/:id
// @access  Private (Admin Only)
export const updateUser = async (req, res) => {
  try {
    const { name, email, role, hospitalName, policeStation, designation, isActive } = req.body;
    let user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    user.hospitalName = hospitalName !== undefined ? hospitalName : user.hospitalName;
    user.policeStation = policeStation !== undefined ? policeStation : user.policeStation;
    user.designation = designation !== undefined ? designation : user.designation;
    if (isActive !== undefined) {
      user.isActive = isActive;
    }

    await user.save();
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin Only)
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get audit logs / activity trails
// @route   GET /api/admin/audit-logs
// @access  Private (Admin Only)
export const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.status(200).json({ success: true, count: logs.length, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
