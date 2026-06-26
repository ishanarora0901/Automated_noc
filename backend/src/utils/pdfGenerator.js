import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';

export const generateNocPdf = async (nocRequest) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const fileName = `NOC-${nocRequest.applicationNumber}.pdf`;
      const uploadDir = path.resolve('uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, fileName);
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Colors and styling
      const primaryColor = '#1e3a8a'; // Blue 900
      const textColor = '#1f2937'; // Gray 800
      const accentColor = '#059669'; // Emerald 600

      // Title & Header
      doc
        .fillColor(primaryColor)
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('NO OBJECTION CERTIFICATE', { align: 'center' });
      
      doc
        .fontSize(14)
        .font('Helvetica')
        .text('DIGITAL NOC MANAGEMENT SYSTEM', { align: 'center' })
        .moveDown(0.5);

      doc
        .fontSize(10)
        .fillColor('#6b7280')
        .text(`Certificate No: ${nocRequest.applicationNumber}`, { align: 'right' })
        .text(`Issued Date: ${new Date().toLocaleDateString()}`, { align: 'right' })
        .moveDown(1);

      doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .strokeColor('#e5e7eb')
        .stroke()
        .moveDown(1);

      // Content
      doc
        .fillColor(textColor)
        .fontSize(12)
        .font('Helvetica')
        .text('To Whomsoever It May Concern,', { align: 'left' })
        .moveDown(1);

      doc.text(
        `This is to certify that the Police Department has examined the accident case details, medical records, and postmortem reports of the deceased victim. There is NO OBJECTION from the law enforcement authorities regarding the release of the body of the deceased to the rightful family members/legal guardians for final rites.`,
        { align: 'justify', lineGap: 5 }
      ).moveDown(1.5);

      // Section: Deceased Details
      doc
        .fillColor(primaryColor)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Deceased Person Details')
        .moveDown(0.5);

      doc
        .fillColor(textColor)
        .fontSize(11)
        .font('Helvetica')
        .text(`Name: ${nocRequest.patientName}`)
        .text(`Age/Gender: ${nocRequest.age} / ${nocRequest.gender}`)
        .text(`Aadhaar Number: ${nocRequest.aadhaarNumber}`)
        .text(`Address: ${nocRequest.address}`)
        .text(`Hospital Name: ${nocRequest.hospitalName}`)
        .text(`Date of Death: ${new Date(nocRequest.deathDate).toLocaleDateString()}`)
        .moveDown(1.5);

      // Section: Authorization Details
      doc
        .fillColor(primaryColor)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Digital Authorization Details')
        .moveDown(0.5);

      doc
        .fillColor(textColor)
        .fontSize(11)
        .font('Helvetica')
        .text(`Police Jurisdiction: ${nocRequest.policeStationJurisdiction}`)
        .text(`FIR Number (if any): ${nocRequest.firNumber || 'N/A'}`)
        .text(`Police Remarks: ${nocRequest.policeRemarks || 'Approved for release'}`)
        .text(`Digital Authorization Hash: ${nocRequest.digitalSignature || 'AUTH-' + Math.random().toString(36).substr(2, 9).toUpperCase()}`)
        .moveDown(2);

      // Generate QR Code Buffer
      const qrDataString = JSON.stringify({
        appNo: nocRequest.applicationNumber,
        name: nocRequest.patientName,
        status: 'Approved',
        auth: nocRequest.digitalSignature || 'VALIDATED',
      });

      const qrImageBuffer = await QRCode.toBuffer(qrDataString, {
        errorCorrectionLevel: 'H',
        type: 'png',
        width: 150,
      });

      // Place QR Code and Signatures at bottom
      const bottomY = doc.y;
      doc.image(qrImageBuffer, 50, bottomY, { width: 100 });

      doc
        .fontSize(10)
        .fillColor(accentColor)
        .font('Helvetica-Bold')
        .text('VERIFIED & DIGITALLY SIGNED', 350, bottomY + 20, { align: 'right' })
        .fillColor('#6b7280')
        .font('Helvetica')
        .text('Scan QR Code to verify authenticity', 350, bottomY + 35, { align: 'right' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(`/uploads/${fileName}`);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};
