const fs = require('fs');
const path = require('path');
const Pdf = require('../models/Pdf');

// @desc    Get all PDFs for currently logged in user
// @route   GET /api/pdf
// @access  Private
exports.getPdfs = async (req, res, next) => {
  try {
    const pdfs = await Pdf.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: pdfs.length,
      data: pdfs,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Upload PDF and save metadata
// @route   POST /api/pdf/upload
// @access  Private
exports.uploadPdf = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a PDF file',
      });
    }

    const { subject, year } = req.body;
    if (!subject || !year) {
      // Clean up uploaded file if fields are missing
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        error: 'Subject and Year are required fields',
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    const pdf = await Pdf.create({
      filename: req.file.originalname,
      subject,
      year: parseInt(year),
      fileUrl,
      user: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: pdf,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ success: false, error: 'Server Error during upload' });
  }
};

// @desc    Delete PDF and remove file from disk
// @route   DELETE /api/pdf/:id
// @access  Private
exports.deletePdf = async (req, res, next) => {
  try {
    const pdf = await Pdf.findById(req.params.id);

    if (!pdf) {
      return res.status(404).json({
        success: false,
        error: 'Document not found',
      });
    }

    // Verify ownership
    if (pdf.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to delete this document',
      });
    }

    // Delete file from disk
    const filePath = path.join(__dirname, '..', 'uploads', path.basename(pdf.fileUrl));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await pdf.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error during delete' });
  }
};
