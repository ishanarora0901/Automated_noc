import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  uploadedAt: { type: Date, default: Date.now },
});

const nocRequestSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      required: true,
      unique: true,
    },
    // Family / User applying
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Deceased Patient Details
    patientName: { type: String, required: true },
    age: { type: Number, required: true },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    aadhaarNumber: { type: String, required: true },
    address: { type: String, required: true },
    
    // Guardian / Next of Kin Info
    guardianName: { type: String, required: true },
    guardianRelation: { type: String, required: true },
    guardianPhone: { type: String, required: true },

    // Accident Details
    accidentDate: { type: Date, required: true },
    accidentLocation: { type: String, required: true },
    policeStationJurisdiction: { type: String, required: true },
    firNumber: { type: String },

    // Hospital Details
    hospitalName: { type: String, required: true },
    doctorName: { type: String, required: true },
    admissionDate: { type: Date },
    deathDate: { type: Date, required: true },
    causeOfDeath: { type: String },

    // Supporting Documents (Identity, FIR, Medical records, Postmortem)
    documents: [documentSchema],

    // Workflow status
    status: {
      type: String,
      enum: [
        'Pending_Hospital', 
        'Verified_Hospital', 
        'Forwarded_Police', 
        'Approved', 
        'Rejected', 
        'Body_Released'
      ],
      default: 'Pending_Hospital',
    },

    // Hospital Verification Info
    hospitalVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    hospitalVerifiedAt: { type: Date },
    hospitalRemarks: { type: String },

    // Police Approval Info
    policeAssignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    policeReviewedAt: { type: Date },
    policeRemarks: { type: String },
    digitalSignature: { type: String }, // Digital hash or sign

    // Generated Certificate Details
    certificateUrl: { type: String },
    qrCodeData: { type: String },

    // Body Release Details
    bodyReleasedAt: { type: Date },
    releasedTo: { type: String },
  },
  { timestamps: true }
);

export const NocRequest = mongoose.model('NocRequest', nocRequestSchema);
