import { NocRequest } from '../models/NocRequest.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import { generateNocPdf } from '../utils/pdfGenerator.js';
import path from 'path';

// Helper to generate application number
const generateAppNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `NOC-${dateStr}-${randomNum}`;
};

// @desc    Submit a new NOC request (Family Member)
// @route   POST /api/noc/request
// @access  Private (Family)
export const createNocRequest = async (req, res) => {
  try {
    const {
      patientName,
      age,
      dateOfBirth,
      gender,
      aadhaarNumber,
      address,
      guardianName,
      guardianRelation,
      guardianPhone,
      accidentDate,
      accidentLocation,
      policeStationJurisdiction,
      firNumber,
      hospitalName,
      doctorName,
      admissionDate,
      deathDate,
      causeOfDeath,
    } = req.body;

    const applicationNumber = generateAppNumber();

    const documents = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploadResult = await uploadToCloudinary(file.path);
        documents.push({
          name: file.originalname,
          url: uploadResult.secure_url,
          uploadedBy: req.user._id,
        });
      }
    }

    const nocRequest = await NocRequest.create({
      applicationNumber,
      applicant: req.user._id,
      patientName,
      age,
      dateOfBirth,
      gender,
      aadhaarNumber,
      address,
      guardianName,
      guardianRelation,
      guardianPhone,
      accidentDate,
      accidentLocation,
      policeStationJurisdiction,
      firNumber,
      hospitalName,
      doctorName,
      admissionDate,
      deathDate,
      causeOfDeath,
      documents,
      status: 'Pending_Hospital',
    });

    // Populate applicant details
    await nocRequest.populate('applicant', 'name email phone');

    // Emit real-time socket event if io is available
    if (req.app.get('io')) {
      req.app.get('io').emit('newNocRequest', {
        message: `New NOC Request submitted for ${patientName}`,
        nocRequest,
      });
    }

    res.status(201).json({ success: true, nocRequest });
  } catch (error) {
    console.error('Error creating NOC request:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all NOC requests (Filtered by Role / Query params)
// @route   GET /api/noc/requests
// @access  Private
export const getNocRequests = async (req, res) => {
  try {
    let filter = {};

    // Filter based on user role
    if (req.user.role === 'Family') {
      filter.applicant = req.user._id;
    } else if (req.user.role === 'Hospital') {
      if (req.user.hospitalName) {
        filter.hospitalName = req.user.hospitalName;
      }
    } else if (req.user.role === 'Police') {
      if (req.user.policeStation) {
        filter.policeStationJurisdiction = req.user.policeStation;
        // Police should only see requests forwarded to them or already actioned by police
        filter.status = { $in: ['Forwarded_Police', 'Approved', 'Rejected', 'Body_Released'] };
      }
    }

    // Advanced filtering from query params
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      filter.$or = [
        { patientName: { $regex: req.query.search, $options: 'i' } },
        { applicationNumber: { $regex: req.query.search, $options: 'i' } },
        { aadhaarNumber: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const requests = await NocRequest.find(filter)
      .populate('applicant', 'name email phone')
      .populate('hospitalVerifiedBy', 'name hospitalName')
      .populate('policeAssignedTo', 'name policeStation')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single NOC request by ID
// @route   GET /api/noc/request/:id
// @access  Private
export const getNocRequestById = async (req, res) => {
  try {
    const request = await NocRequest.findById(req.params.id)
      .populate('applicant', 'name email phone')
      .populate('hospitalVerifiedBy', 'name hospitalName')
      .populate('policeAssignedTo', 'name policeStation');

    if (!request) {
      return res.status(404).json({ success: false, message: 'NOC request not found' });
    }

    res.status(200).json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify and Forward NOC Request to Police (Hospital Staff)
// @route   PUT /api/noc/request/:id/verify-forward
// @access  Private (Hospital)
export const verifyAndForwardNoc = async (req, res) => {
  try {
    const { hospitalRemarks } = req.body;
    let nocRequest = await NocRequest.findById(req.params.id);

    if (!nocRequest) {
      return res.status(404).json({ success: false, message: 'NOC Request not found' });
    }

    // Process additional uploaded documents (e.g., Postmortem report, hospital report)
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploadResult = await uploadToCloudinary(file.path);
        nocRequest.documents.push({
          name: file.originalname,
          url: uploadResult.secure_url,
          uploadedBy: req.user._id,
        });
      }
    }

    nocRequest.status = 'Forwarded_Police';
    nocRequest.hospitalVerifiedBy = req.user._id;
    nocRequest.hospitalVerifiedAt = new Date();
    nocRequest.hospitalRemarks = hospitalRemarks || 'Verified and forwarded to police department.';

    await nocRequest.save();
    await nocRequest.populate('applicant', 'name email phone');
    await nocRequest.populate('hospitalVerifiedBy', 'name hospitalName');

    if (req.app.get('io')) {
      req.app.get('io').emit('nocStatusUpdate', {
        message: `NOC Request ${nocRequest.applicationNumber} verified by Hospital and forwarded to Police.`,
        nocRequest,
      });
    }

    res.status(200).json({ success: true, nocRequest });
  } catch (error) {
    console.error('Error forwarding NOC:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or Reject NOC Request (Police Officer)
// @route   PUT /api/noc/request/:id/police-action
// @access  Private (Police)
export const policeActionNoc = async (req, res) => {
  try {
    const { action, policeRemarks } = req.body; // action: 'Approve' or 'Reject'
    let nocRequest = await NocRequest.findById(req.params.id);

    if (!nocRequest) {
      return res.status(404).json({ success: false, message: 'NOC Request not found' });
    }

    if (action === 'Approve') {
      nocRequest.status = 'Approved';
      nocRequest.policeRemarks = policeRemarks || 'Application verified and approved.';
      // Generate digital signature hash
      nocRequest.digitalSignature = 'AUTH-SIG-' + Math.random().toString(36).substr(2, 10).toUpperCase();
      
      // Generate PDF Certificate with QR code
      const pdfUrl = await generateNocPdf(nocRequest);
      nocRequest.certificateUrl = pdfUrl;
      nocRequest.qrCodeData = JSON.stringify({
        appNo: nocRequest.applicationNumber,
        status: 'Approved',
        auth: nocRequest.digitalSignature
      });
    } else if (action === 'Reject') {
      nocRequest.status = 'Rejected';
      nocRequest.policeRemarks = policeRemarks || 'Application rejected due to discrepancies or pending investigation.';
    } else {
      return res.status(400).json({ success: false, message: 'Invalid police action specified' });
    }

    nocRequest.policeAssignedTo = req.user._id;
    nocRequest.policeReviewedAt = new Date();

    await nocRequest.save();
    await nocRequest.populate('applicant', 'name email phone');
    await nocRequest.populate('policeAssignedTo', 'name policeStation');

    if (req.app.get('io')) {
      req.app.get('io').emit('nocStatusUpdate', {
        message: `NOC Request ${nocRequest.applicationNumber} has been ${action.toLowerCase()}d by Police.`,
        nocRequest,
      });
    }

    res.status(200).json({ success: true, nocRequest });
  } catch (error) {
    console.error('Error in police action:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark body as released (Hospital Staff)
// @route   PUT /api/noc/request/:id/release-body
// @access  Private (Hospital)
export const releaseBody = async (req, res) => {
  try {
    const { releasedTo } = req.body;
    let nocRequest = await NocRequest.findById(req.params.id);

    if (!nocRequest) {
      return res.status(404).json({ success: false, message: 'NOC Request not found' });
    }

    if (nocRequest.status !== 'Approved') {
      return res.status(400).json({ success: false, message: 'Cannot release body. NOC is not approved yet.' });
    }

    nocRequest.status = 'Body_Released';
    nocRequest.bodyReleasedAt = new Date();
    nocRequest.releasedTo = releasedTo || nocRequest.guardianName;

    await nocRequest.save();
    await nocRequest.populate('applicant', 'name email phone');

    if (req.app.get('io')) {
      req.app.get('io').emit('nocStatusUpdate', {
        message: `Body released to family for NOC Request ${nocRequest.applicationNumber}.`,
        nocRequest,
      });
    }

    res.status(200).json({ success: true, nocRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
