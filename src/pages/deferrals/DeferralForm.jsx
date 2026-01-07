import React, { useState, useEffect, useMemo } from "react";
import { loanTypes as globalLoanTypes } from "../docTypes";
import {
  Card,
  Row,
  Col,
  Button,
  Input,
  AutoComplete,
  Select,
  DatePicker,
  Table,
  Tag,
  Upload,
  Divider,
  Typography,
  Modal,
  Steps,
  Space,
  message,
  Form,
  InputNumber,
  Descriptions,
  Tooltip,
  List
} from "antd";
import {
  SearchOutlined,
  UserOutlined,
  FileTextOutlined,
  UploadOutlined,
  BankOutlined,
  CalendarOutlined,
  FileOutlined,
  ArrowLeftOutlined,
  EyeOutlined,
  DeleteOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FileImageOutlined,
  InfoCircleOutlined,
  MailOutlined
} from "@ant-design/icons";

import deferralService from '../../service/localDeferralService';
import { useGetCustomersQuery, useGetUsersQuery } from "../../api/userApi";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

// Import the separate components
import DocumentPicker from "../../components/deferrals/DocumentPicker";
import ApproverSelector from "../../components/deferrals/ApproverSelector";
import FacilityTable from "../../components/deferrals/FacilityTable";

// Theme colors from MyQueue
const PRIMARY_PURPLE = "#2B1C67";
const PRIMARY_BLUE = "#164679";
const ACCENT_LIME = "#b5d334";
const SECONDARY_BLUE = "#164679";
const SUCCESS_GREEN = "#52c41a";
const ERROR_RED = "#ff4d4f";
const WARNING_ORANGE = "#faad14";

const { Text, Title } = Typography;
const { TextArea } = Input;
const { Option } = Select;

// MOCK CUSTOMER DATABASE
const MOCK_CUSTOMER_DATABASE = [
  {
    customerNumber: "12345",
    customerName: "Sample Customer",
    businessName: "Sample Business Ltd",
    accountNumber: "1234567890",
    accountType: "Business Current",
    loanTypes: ["Business Loan", "Asset Finance"],
    loanAmount: 55000000,
    relationshipManager: "Unassigned",
    customerSince: "2020-09-30",
    email: "sample@example.com",
    phone: "+254700000000"
  },
  {
    customerNumber: "23456",
    customerName: "JAVAN DAVE",
    businessName: "JAVAN DAVE AND SONS",
    accountNumber: "2345678901",
    accountType: "Business Current",
    loanTypes: ["Mortgage DCL", "Construction Loan"],
    loanAmount: 75000000,
    relationshipManager: "John Doe",
    customerSince: "2020-03-15",
    email: "javan.dave@business.com",
    phone: "+254712345001"
  },
  {
    customerNumber: "34567",
    customerName: "DIANA MWANGI",
    businessName: "DIANA MWANGI AND DAUGHTERS",
    accountNumber: "3456789012",
    accountType: "Corporate Account",
    loanTypes: ["Buy & Build", "Construction Loan"],
    loanAmount: 45000000,
    relationshipManager: "John Doe",
    customerSince: "2019-07-22",
    email: "diana.mwangi@dmdaughters.co.ke",
    phone: "+254712345002"
  },
  {
    customerNumber: "45678",
    customerName: "LUCY NYAMBURA",
    businessName: "LUCY NYAMBURA AND SONS",
    accountNumber: "4567890123",
    accountType: "Business Current",
    loanTypes: ["Construction Loan", "Asset Finance"],
    loanAmount: 85000000,
    relationshipManager: "John Doe",
    customerSince: "2021-01-10",
    email: "lucy.nyambura@lns.co.ke",
    phone: "+254712345003"
  },
  {
    customerNumber: "56789",
    customerName: "JOHN KAMAU",
    businessName: "KAMAU ENTERPRISES LTD",
    accountNumber: "5678901234",
    accountType: "Corporate Account",
    loanTypes: ["Secured Loan DCL", "Business Loan"],
    loanAmount: 125000000,
    relationshipManager: "John Doe",
    customerSince: "2018-11-05",
    email: "john.kamau@kamauenterprises.co.ke",
    phone: "+254712345004"
  },
  {
    customerNumber: "67890",
    customerName: "MARY WANJIKU",
    businessName: "MWANIKI TRADERS",
    accountNumber: "6789012345",
    accountType: "Business Current",
    loanTypes: ["Stock Loan DCL", "Business Loan"],
    loanAmount: 35000000,
    relationshipManager: "John Doe",
    customerSince: "2022-05-18",
    email: "mary.wanjiku@mwanikitraders.co.ke",
    phone: "+254712345005"
  }
];

export default function DeferralForm({ userId, onSuccess, onCancel }) {
  const navigate = useNavigate();
  
  // ----------------------
  // STATES
  // ----------------------
  const [showSearchForm, setShowSearchForm] = useState(false);
  const [isCustomerFetched, setIsCustomerFetched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  
  // User state - will be populated from your auth system
  const [currentUser, setCurrentUser] = useState({
    name: "",
    role: "",
    email: "",
    employeeId: ""
  });

  const [customerName, setCustomerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountType, setAccountType] = useState("");
  const [loanType, setLoanType] = useState("");

  const [approvers, setApprovers] = useState([""]);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [isFetching, setIsFetching] = useState(false);

  const [deferralTitle, setDeferralTitle] = useState("");
  const [deferralType, setDeferralType] = useState("");
  const [daysSought, setDaysSought] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [originalDueDate, setOriginalDueDate] = useState("");
  const [previousDeferredDays, setPreviousDeferredDays] = useState([10]);
  const [daysSoughtRows, setDaysSoughtRows] = useState([10]);
  const [cumulativeDeferredDays, setCumulativeDeferredDays] = useState([20]);
  const [dclNumber, setDclNumber] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [deferralDescription, setDeferralDescription] = useState("");

  // Customer search form state
  const [searchCustomerNumber, setSearchCustomerNumber] = useState("");
  const [searchLoanType, setSearchLoanType] = useState("");

  // Load customers and RMs from API (used by Create DCL Checklist)
  const { data: customers = [], isLoading: customersLoading } = useGetCustomersQuery();
  const { data: users = [] } = useGetUsersQuery();
  const rms = users.filter((u) => u.role?.toLowerCase() === "rm");

  // Use the canonical loan types from Create DCL Checklist (src/pages/docTypes.js)
  const allLoanTypes = useMemo(() => (globalLoanTypes || []), []);

  // Auth user from Redux
  const authUser = useSelector((state) => state.auth.user);

  // File upload states
  const [dclFile, setDclFile] = useState(null);
  const [additionalFiles, setAdditionalFiles] = useState([]);

  // ----------------------
  // EFFECT to get current user (prefer Redux auth state)
  // ----------------------
  useEffect(() => {
    // Prefer auth user from Redux
    if (authUser && authUser.name) {
      setCurrentUser({
        name: authUser.name,
        role: authUser.role || "Relationship Manager",
        email: authUser.email || "",
        employeeId: authUser.employeeId || authUser.id || ""
      });
      return;
    }

    // Next fallback: try app auth in localStorage under 'user' (set by authSlice)
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const parsed = JSON.parse(stored);
        const u = parsed?.user || parsed;
        if (u && u.name) {
          setCurrentUser({
            name: u.name,
            role: u.role || "Relationship Manager",
            email: u.email || "",
            employeeId: u.employeeId || u.id || ""
          });
          return;
        }
      }
    } catch (err) {
      console.warn('Could not parse local auth user from localStorage', err);
    }

    // Next fallback: try legacy localStorage key 'currentUser'
    try {
      const userData = localStorage.getItem('currentUser');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setCurrentUser({
          name: parsedUser.name || "Current User",
          role: parsedUser.role || "Relationship Manager",
          email: parsedUser.email || "",
          employeeId: parsedUser.employeeId || ""
        });
        setApprovers(prev => {
          const arr = [...prev];
          arr[0] = parsedUser.name || "Current User";
          return arr;
        });
        return;
      }
    } catch (err) {
      console.warn('Could not parse legacy currentUser from localStorage', err);
    }

    // Final fallback to generic label
    setCurrentUser({
      name: "Current User",
      role: "Relationship Manager",
      email: "",
      employeeId: ""
    });
  }, [authUser]);

  // ----------------------
  // FORMAT LOAN TYPE FUNCTION
  // ----------------------
  const formatLoanType = (loanType) => {
    if (!loanType) return "Not selected";
    
    const loanTypeMap = {
      "asset finance": "Asset Finance",
      "business loan": "Business Loan", 
      "consumer": "Consumer",
      "mortgage": "Mortgage",
      "construction": "Construction Loan",
      "shamba loan": "Shamba Loan",
      "mortgage dcl": "Mortgage DCL",
      "buy & build": "Buy & Build",
      "construction loan": "Construction Loan",
      "secured loan dcl": "Secured Loan DCL",
      "stock loan dcl": "Stock Loan DCL"
    };
    
    return loanTypeMap[loanType.toLowerCase()] || 
           loanType.charAt(0).toUpperCase() + loanType.slice(1);
  };

  // ----------------------
  // HANDLERS for ApproverSelector
  // ----------------------
  const addApprover = () => setApprovers([...approvers, ""]);
  
  const updateApprover = (index, value) => {
    const arr = [...approvers];
    arr[index] = value;
    setApprovers(arr);
  };
  
  const removeApprover = (index) =>
    setApprovers(approvers.filter((_, i) => i !== index));

  // ----------------------
  // CALCULATE EXTENSION DUE DATE
  // ----------------------
  const calculateExtensionDueDate = (cumulativeDays, originalDate) => {
    if (!cumulativeDays || cumulativeDays === 0 || !originalDate) return;
    
    const cumulativeInt = parseInt(cumulativeDays);
    if (isNaN(cumulativeInt)) return;
    
    // Calculate next due date: original due date + cumulative days
    const originalDue = dayjs(originalDate);
    const nextDue = originalDue.add(cumulativeInt, 'day');
    
    // Format as YYYY-MM-DD for the state
    const calculatedDate = nextDue.format("YYYY-MM-DD");
    setNextDueDate(calculatedDate);
    
    // Show informational message
    const daysDiff = nextDue.diff(originalDue, 'day');
    
    message.info({
      content: (
        <div>
          <div>Next Due Date auto-calculated for Extension:</div>
          <div style={{ fontWeight: 'bold', marginTop: '4px' }}>
            {nextDue.format('DD MMMM YYYY')} ({daysDiff} days from original due date)
          </div>
        </div>
      ),
      duration: 4,
    });
  };

  // ----------------------
  // CUSTOMER FETCH
  // ----------------------
  const fetchCustomer = async () => {
    try {
      setIsFetching(true);

      // Try to find customer from API-loaded customers first
      const lookupNumber = searchCustomerNumber || customerNumber;
      const customerData = customers.find(
        (c) => c.customerNumber === lookupNumber || c.customerNumber === (lookupNumber || "")
      ) || MOCK_CUSTOMER_DATABASE.find((c) => c.customerNumber === lookupNumber);

      if (!customerData) {
        message.error(`Customer with number ${lookupNumber} not found`);
        setIsFetching(false);
        return;
      }

      // Check if selected loan type is valid for this customer
      if (searchLoanType && (!customerData.loanTypes || !customerData.loanTypes.includes(searchLoanType))) {
        message.warning(`Customer doesn't have ${formatLoanType(searchLoanType)}. Available loan types: ${(customerData.loanTypes || []).map(lt => formatLoanType(lt)).join(', ')}`);
      }

      // Populate fields from customer data (support different property names)
      const name = customerData.name || customerData.customerName || "";
      const business = customerData.businessName || "";

      setCustomerName(name);
      setBusinessName(business);
      setCustomerNumber(customerData.customerNumber);
      setAccountNumber(customerData.accountNumber || "");
      setAccountType(customerData.accountType || "");
      setLoanType(searchLoanType || (customerData.loanTypes && customerData.loanTypes[0]) || "");
      setDeferralTitle(`${name} — ${business}`);
      setLoanAmount(customerData.loanAmount ? (customerData.loanAmount > 75000000 ? "above75" : "below75") : "");

      setIsCustomerFetched(true);
      setShowSearchForm(false);

      // Clear search form
      setSearchCustomerNumber("");
      setSearchLoanType("");

      // Show success message
      message.success(`Customer ${name} loaded successfully`);
    } catch (error) {
      message.error("Error fetching customer data");
      console.error("Fetch error:", error);
    } finally {
      setIsFetching(false);
    }
  };

  // ----------------------
  // FILE UPLOAD HANDLERS
  // ----------------------
  const handleDCLUpload = (file) => {
    const allowedTypes = ['.pdf', '.PDF', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      message.error(`File type not allowed. Please upload: ${allowedTypes.join(', ')}`);
      return false;
    }
    
    setDclFile(file);
    message.success(`${file.name} selected for DCL upload`);
    return false;
  };

  const handleAdditionalFileUpload = (file) => {
    const allowedTypes = ['.pdf', '.PDF', '.doc', '.docx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      message.error(`File type not allowed. Please upload: ${allowedTypes.join(', ')}`);
      return false;
    }
    
    const newFileList = [...additionalFiles, file];
    setAdditionalFiles(newFileList);
    message.success(`${file.name} added to additional documents`);
    return false;
  };

  const removeDCLFile = () => {
    setDclFile(null);
    message.info('DCL file removed');
  };

  const removeAdditionalFile = (file) => {
    const newFileList = additionalFiles.filter(f => f.uid !== file.uid);
    setAdditionalFiles(newFileList);
    message.info(`${file.name} removed`);
  };

  // ----------------------
  // DOCUMENT VIEW HANDLER
  // ----------------------
  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop().toLowerCase();
    switch (extension) {
      case 'pdf':
        return <FilePdfOutlined style={{ color: ERROR_RED }} />;
      case 'doc':
      case 'docx':
        return <FileWordOutlined style={{ color: PRIMARY_BLUE }} />;
      case 'xls':
      case 'xlsx':
        return <FileExcelOutlined style={{ color: SUCCESS_GREEN }} />;
      case 'png':
      case 'jpg':
      case 'jpeg':
        return <FileImageOutlined style={{ color: WARNING_ORANGE }} />;
      default:
        return <FileOutlined />;
    }
  };

  const handleViewDocument = (file) => {
    if (file && file.originFileObj) {
      const fileURL = URL.createObjectURL(file.originFileObj);
      window.open(fileURL, '_blank');
      setTimeout(() => {
        URL.revokeObjectURL(fileURL);
      }, 10000);
      message.info(`Opening ${file.name}`);
    } else if (file) {
      const fileURL = URL.createObjectURL(file);
      window.open(fileURL, '_blank');
      setTimeout(() => {
        URL.revokeObjectURL(fileURL);
      }, 10000);
      message.info(`Opening ${file.name}`);
    }
  };

  // ----------------------
  // RENDER DOCUMENT LIST ITEMS
  // ----------------------
  const renderDocumentItem = (file, isDCL = false) => {
    const fileSize = file.size ? `${(file.size / 1024).toFixed(2)} KB` : 'Size unknown';
    
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 12px',
        border: '1px solid #f0f0f0',
        borderRadius: '6px',
        marginBottom: '8px',
        backgroundColor: '#fafafa'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {getFileIcon(file.name)}
          <div>
            <Text strong style={{ display: 'block', fontSize: '13px' }}>
              {file.name}
            </Text>
            <Text type="secondary" style={{ fontSize: '11px' }}>
              {fileSize}
            </Text>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Tooltip title="View document">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: PRIMARY_BLUE }} />}
              onClick={() => handleViewDocument(file)}
            />
          </Tooltip>
          <Tooltip title="Delete document">
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => isDCL ? removeDCLFile() : removeAdditionalFile(file)}
            />
          </Tooltip>
        </div>
      </div>
    );
  };

  // ----------------------
  // CALCULATE NEXT DUE DATE FOR NEW DEFERRAL
  // ----------------------
  const calculateNextDueDateForNew = (days) => {
    if (!days) return "";
    
    const daysInt = parseInt(days);
    if (isNaN(daysInt)) return "";
    
    const today = dayjs();
    const nextDue = today.add(daysInt, 'day');
    
    return nextDue.format("YYYY-MM-DD");
  };

  // ----------------------
  // HANDLE DAYS SOUGHT CHANGE FOR NEW DEFERRAL
  // ----------------------
  const handleDaysSoughtChange = (value) => {
    setDaysSought(value);
    
    if (value) {
      const calculatedDate = calculateNextDueDateForNew(value);
      setNextDueDate(calculatedDate);
      
      const today = dayjs();
      const nextDue = dayjs(calculatedDate);
      const daysDiff = nextDue.diff(today, 'day');
      
      message.info({
        content: (
          <div>
            <div>Next Due Date auto-calculated:</div>
            <div style={{ fontWeight: 'bold', marginTop: '4px' }}>
              {nextDue.format('DD MMMM YYYY')} ({daysDiff} days from today)
            </div>
          </div>
        ),
        duration: 4,
      });
    } else {
      setNextDueDate("");
    }
  };

  // ----------------------
  // REAL EMAIL SENDING FUNCTION
  // ----------------------
  const sendDeferralEmailToApprover = async (deferralData) => {
    setIsSendingEmail(true);
    let serverUrl;
    try {
      // Try server-side send first
      const serverUrl = (window.__EMAIL_SERVER_URL__) || `${window.location.protocol}//${window.location.hostname}:4001`;
      console.info(`[sendDeferralEmailToApprover] Using email server: ${serverUrl}`);
      const resp = await fetch(`${serverUrl}/api/send-deferral`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deferralData),
      });

      const json = await resp.json().catch(() => null);
      if (resp.ok && json && json.success) {
        message.success('Email sent via server');
        // Return structured fields so callers can read approvalLink, messageId and recipient
        return { success: true, sentVia: 'server', to: json.to, subject: json.subject, approvalLink: json.approvalLink, messageId: json.messageId };
      }

      // Fallback to local notify helper
      const serverErrorMsg = (json && json.error) ? json.error : `HTTP ${resp.status}`;
      message.error(`Server email send failed at ${serverUrl}: ${serverErrorMsg}. Falling back to local mailer.`);
      console.warn('Server send failed or returned error, falling back to local notify. Server URL:', serverUrl, 'Response:', json);
      const { notifyFirstApprover } = await import('../../utils/realEmailService');
      const fallback = await notifyFirstApprover(deferralData);
      if (fallback && fallback.approvalLink) {
        message.info({
          content: (
            <div>
              <div>Fallback mock email sent to <strong>{fallback.to || 'approver'}</strong></div>
              <div style={{ marginTop: 6 }}>
                <a href={fallback.approvalLink} target="_blank" rel="noopener noreferrer">Open approval page</a>
              </div>
            </div>
          ),
        });
      } else {
        message.info(`Fallback mock email sent to ${fallback.to || (fallback.to === undefined ? 'approver' : '')}`);
      }
      return fallback;
    } catch (error) {
      console.error('Email sending error (server fallback). Server URL:', serverUrl, error);
      message.error(`Email server unreachable at ${serverUrl}: ${error.message || error}. Falling back to local notifier.`);
      try {
        const { notifyFirstApprover } = await import('../../utils/realEmailService');
        const fallback = await notifyFirstApprover(deferralData);
        if (fallback && fallback.approvalLink) {
          message.info({
            content: (
              <div>
                <div>Fallback mock email sent to <strong>{fallback.to || 'approver'}</strong></div>
                <div style={{ marginTop: 6 }}>
                  <a href={fallback.approvalLink} target="_blank" rel="noopener noreferrer">Open approval page</a>
                </div>
              </div>
            ),
          });
        } else {
          message.info(`Fallback mock email sent to ${fallback.to || 'approver'}`);
        }
        return fallback;
      } catch (err) {
        console.error('Fallback notify also failed:', err);
        message.error('Fallback email notifier failed. Check console for details.');
        throw err;
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  // ----------------------
  // SUBMIT HANDLER (UPDATED WITH REAL EMAIL)
  // ----------------------
  const handleSubmitDeferral = async () => {
    setIsSubmitting(true);
    try {
      if (!deferralTitle) {
        message.error("Please enter a deferral title");
        setIsSubmitting(false);
        return;
      }
      
      if (!dclNumber) {
        message.error("Please enter DCL number");
        setIsSubmitting(false);
        return;
      }
      
      if (!dclFile) {
        message.error("Please upload DCL document");
        setIsSubmitting(false);
        return;
      }
      
      const hasApprover = approvers.some(approver => approver !== "");
      if (!hasApprover) {
        message.error("Please select at least one approver");
        setIsSubmitting(false);
        return;
      }
      
      const firstApprover = approvers.find(a => a !== "") || "Pending";
      
      const formData = new FormData();
      if (dclFile) {
        formData.append('dclDocument', dclFile);
      }
      
      additionalFiles.forEach((file, index) => {
        formData.append(`additionalDocument_${index}`, file);
      });
      
      const expiryIso = nextDueDate ? dayjs(nextDueDate).endOf('day').toISOString() : null;
      const documentsForList = (selectedDocuments || []).map(doc => {
        if (!doc) return { name: 'Document', status: 'pending' };
        if (typeof doc === 'string') return { name: doc, status: 'pending' };
        return { name: doc.name || doc.label || doc.value || 'Document', status: doc.status || 'pending' };
      });

      // Build attachments array from DCL + additional files
      const attachmentsForSave = [];
      if (dclFile) {
        attachmentsForSave.push({
          id: `att_dcl_${Date.now()}`,
          name: dclFile.name || 'DCL Document',
          size: dclFile.size ? `${(dclFile.size / (1024 * 1024)).toFixed(2)} MB` : null,
          type: dclFile.name ? dclFile.name.split('.').pop().toLowerCase() : null,
          uploadDate: new Date().toISOString(),
          url: URL.createObjectURL(dclFile)
        });
      }
      additionalFiles.forEach((file, idx) => {
        attachmentsForSave.push({
          id: `att_${Date.now()}_${idx}`,
          name: file.name || `file_${idx}`,
          size: file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : null,
          type: file.name ? file.name.split('.').pop().toLowerCase() : null,
          uploadDate: new Date().toISOString(),
          url: URL.createObjectURL(file)
        });
      });

      const APPROVER_EMAIL_MAP = {
    'Eric Ouma': 'ericouma4188@gmail.com',
    'Annastacia Muchau': 'annastacia@example.com',
    'Cynthia Cherono': 'cynthia@example.com'
  };

  const newDeferral = {
  _id: `deferral_${Date.now()}`,
  deferralNumber: deferralService.getNextDeferralNumber(),
  dclNo: dclNumber,
  customerNumber: customerNumber,
  customerName: customerName,
  businessName: businessName,
  loanType: formatLoanType(loanType),
  deferralTitle: deferralTitle,
  // Fields used by RM/Creator listings
  documentName: documentsForList.length ? documentsForList[0].name : deferralTitle,
  deferralReason: deferralDescription,
  rmComments: deferralDescription,
  deferralType: deferralType,
  status: "deferral_requested",
  daysSought: parseInt(daysSought) || 0,
  requestedDate: new Date().toISOString(),
  expiryDate: expiryIso,
  requestedExpiry: expiryIso,
  originalDueDate: originalDueDate || null,
  currentApprover: { 
    _id: "creator1", 
    name: approvers.find(a => a !== "") || "Pending",
    email: (() => {
      const first = approvers.find(a => a !== "") || "";
      const base = first.split('(')[0].trim();
      return APPROVER_EMAIL_MAP[base] || 'ericouma4188@gmail.com';
    })()
  },
  rmReason: deferralDescription,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  slaExpiry: dayjs().add(7, 'days').toISOString(),
  canEdit: true,
  canWithdraw: true,
  attachments: attachmentsForSave,
  documents: documentsForList,
  priority: 'medium',
  daysRemaining: expiryIso ? dayjs(expiryIso).diff(dayjs(), 'day') : null,
  history: [
    { 
      action: "Requested", 
      user: `${currentUser.name} (RM)`,
      date: new Date().toISOString(), 
      notes: "Deferral request submitted",
      comment: deferralDescription,
      userRole: "RM"
    }
  ],
  accountNumber: accountNumber,
  accountType: accountType,
  selectedDocuments: selectedDocuments,
  facilities: facilities,
  approverFlow: approvers.filter(a => a !== ""),
  assignedRM: { name: currentUser.name, id: currentUser.employeeId, email: currentUser.email },
  createdBy: currentUser.name,
  createdByRole: currentUser.role,
  createdByEmployeeId: currentUser.employeeId,
  rmRequestedBy: { name: currentUser.name, email: currentUser.email, employeeId: currentUser.employeeId },
  deferralRequestedAt: new Date().toISOString()
};

      console.log("Submitting deferral:", newDeferral);
      
      message.loading({ 
        content: (
          <div>
            <div>Submitting deferral request...</div>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Deferral Number: {newDeferral.deferralNumber}
            </div>
          </div>
        ), 
        key: 'submit', 
        duration: 0 
      });
      
      // Step 1: Save deferral (simulate API call)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Step 2: SEND REAL EMAIL TO APPROVER
      try {
        message.loading({ 
          content: (
            <div>
              <MailOutlined style={{ marginRight: 8 }} />
              Sending email notification to approver...
            </div>
          ), 
          key: 'email', 
          duration: 0 
        });
        
        const emailResult = await sendDeferralEmailToApprover(newDeferral);
        
        if (emailResult && emailResult.success) {
          message.success({
            content: (
              <div>
                <div><strong>✅ Deferral Submitted Successfully!</strong></div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  <MailOutlined /> Email sent to: {emailResult.to}
                </div>
                <div style={{ fontSize: '11px', marginTop: '2px', color: '#666' }}>
                  Message ID: {emailResult.messageId}
                </div>
                <div style={{ fontSize: '11px', marginTop: '2px', color: '#666' }}>
                  Check SendGrid dashboard for delivery status
                </div>
                {emailResult.approvalLink && (
                  <div style={{ fontSize: '12px', marginTop: '6px' }}>
                    <a href={emailResult.approvalLink} target="_blank" rel="noopener noreferrer">
                      Open approval page
                    </a>
                  </div>
                )}
              </div>
            ),
            duration: 5,
            key: 'email'
          });
        } else {
          message.warning({
            content: (
              <div>
                <strong>⚠️ Deferral Submitted</strong>
                <div style={{ fontSize: '12px', marginTop: '4px', color: WARNING_ORANGE }}>
                  Deferral saved but email failed to send
                </div>
                <div style={{ fontSize: '11px', marginTop: '2px', color: '#666' }}>
                  Error: {emailResult?.error || 'Unknown error'}
                </div>
              </div>
            ),
            duration: 5,
            key: 'email'
          });
        }
        
      } catch (emailError) {
        console.error('Email sending error:', emailError);
        message.warning({
          content: (
            <div>
              <strong>Deferral Submitted</strong>
              <div style={{ fontSize: '12px', marginTop: '4px', color: WARNING_ORANGE }}>
                Deferral saved but email system error occurred
              </div>
              <div style={{ fontSize: '11px', marginTop: '2px', color: '#666' }}>
                Check console for details
              </div>
            </div>
          ),
          duration: 4,
          key: 'email'
        });
      }
      // Save to localStorage
      try {
        deferralService.addDeferral(newDeferral);
        console.log('✅ Deferral saved via service:', newDeferral.deferralNumber);
      } catch (error) {
        console.error('❌ Error saving deferral via service:', error);
      }
      // Final success message
      message.success({
        content: (
          <div>
            <strong>🎉 Deferral Process Complete!</strong>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Redirecting to My Deferrals...
            </div>
          </div>
        ),
        duration: 3,
        key: 'submit'
      });
      
      // Navigate back after delay or call onSuccess if provided
      setTimeout(() => {
        if (typeof onSuccess === 'function') {
          onSuccess();
        } else {
          navigate('/rm/deferrals/pending');
        }
      }, 2000);
      
    } catch (error) {
      message.error({
        content: (
          <div>
            <strong>Failed to submit deferral</strong>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Please try again or contact support
            </div>
          </div>
        ),
        key: 'submit'
      });
      console.error("Submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------
  // RENDER CUSTOMER SEARCH FORM (uses DB customers + RM list like Create DCL Checklist)
  // ----------------------
  const renderCustomerSearchForm = () => {
    // Map customers -> options usable by AutoComplete
    const customerOptions = (customers || MOCK_CUSTOMER_DATABASE).map((cust) => ({
      label: cust.customerNumber,
      value: cust.customerNumber,
      id: cust._id || cust.customerNumber,
      name: cust.name || cust.customerName,
      businessName: cust.businessName || "",
      loanTypes: cust.loanTypes || []
    }));

    const handleCustomerSelect = (value, option) => {
      // When user picks from dropdown, set the search number and fetch
      setSearchCustomerNumber(value);
      // Auto-run fetch to populate details
      setTimeout(() => fetchCustomer(), 50);
    };

    if (customersLoading) return (
      <div style={{ textAlign: 'center', padding: 24 }}>
        <Text>Loading customers...</Text>
      </div>
    );

    return (
      <>
        <Divider style={{ margin: "24px 0" }} />

        <div style={{ textAlign: "left", marginBottom: 32 }}>
          <Form layout="vertical">
            <Form.Item
              label="Select Customer Number"
            >
              <AutoComplete
                style={{ width: "100%", marginBottom: 8 }}
                options={customerOptions}
                placeholder="Select Customer Number..."
                onSelect={handleCustomerSelect}
                onChange={(val) => setSearchCustomerNumber(val)}
                value={searchCustomerNumber}
                filterOption={(input, option) =>
                  option?.value?.toLowerCase().includes(input.toLowerCase()) ||
                  option?.label?.toLowerCase().includes(input.toLowerCase())
                }
              >
                <Input size="large" />
              </AutoComplete>

              {searchCustomerNumber && (
                (() => {
                  const found = (customers || MOCK_CUSTOMER_DATABASE).find(c => c.customerNumber === searchCustomerNumber);
                  return found ? (
                    <div style={{
                      padding: "8px",
                      backgroundColor: "#f6ffed",
                      borderRadius: 4,
                      marginTop: 4,
                      fontSize: 12
                    }}>
                      <Text strong>{found.name || found.customerName}</Text>
                      <Text type="secondary" style={{ display: "block", fontSize: 11 }}>
                        {found.businessName || ''}
                      </Text>
                    </div>
                  ) : (
                    <div style={{
                      padding: "8px",
                      backgroundColor: "#fff7e6",
                      borderRadius: 4,
                      marginTop: 4,
                      fontSize: 12
                    }}>
                      <Text type="warning">Customer not found</Text>
                    </div>
                  );
                })()
              )}
            </Form.Item>



            <Form.Item label="Loan Type">
              <Select
                showSearch
                size="large"
                style={{ width: "100%" }}
                value={searchLoanType}
                onChange={setSearchLoanType}
                placeholder="Start typing to find a loan type..."
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option.children || "").toString().toLowerCase().includes(input.toLowerCase()) ||
                  (option.value || "").toString().toLowerCase().includes(input.toLowerCase())
                }
                allowClear
              >
                {allLoanTypes.map(loanType => (
                  <Option key={loanType} value={loanType}>
                    {formatLoanType(loanType)}
                  </Option>
                ))}
              </Select>
            </Form.Item>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 24 }}>
              <Button
                type="default"
                onClick={() => setShowSearchForm(false)}
                size="large"
              >
                Cancel
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  if (!searchCustomerNumber) {
                    message.warning('Please select a customer first');
                    return;
                  }
                  if (!searchLoanType) {
                    message.warning('Please select a loan type');
                    return;
                  }
                  fetchCustomer();
                }}
                loading={isFetching}
                size="large"
                style={{
                  backgroundColor: (!searchCustomerNumber || !searchLoanType) ? "#d9d9d9" : PRIMARY_PURPLE,
                  borderColor: (!searchCustomerNumber || !searchLoanType) ? "#d9d9d9" : PRIMARY_PURPLE,
                }}
              >
                {isFetching ? "Fetching..." : "Fetch Customer"}
              </Button>
            </div>
          </Form>
        </div>
      </>
    );
  };

  // ----------------------
  // RENDER FUNCTIONS
  // ----------------------
  const renderCustomerInfoCard = () => {
    const firstApprover = approvers.find(a => a !== "") || "Pending";
    
    return (
      <Card
        size="small"
        title={
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              width: 4,
              height: 20,
              backgroundColor: ACCENT_LIME,
              marginRight: 12,
              borderRadius: 2
            }} />
            <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
              Customer Information
            </Title>
          </div>
        }
        style={{
          marginBottom: 24,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
        headStyle={{
          borderBottom: "1px solid #f0f0f0",
          padding: "12px 16px",
        }}
        bodyStyle={{
          padding: "16px"
        }}
      >
        <Descriptions size="middle" column={{ xs: 1, sm: 2, lg: 3 }}>
          <Descriptions.Item label="Customer Name">
            <Text strong style={{ color: PRIMARY_PURPLE }}>
              {customerName}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="Customer Number">
            <Text strong style={{ color: PRIMARY_BLUE }}>
              {customerNumber}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="DCL No">
            <Text strong style={{ color: SECONDARY_BLUE }}>
              {dclNumber || "Not entered"}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="Created At">
            <div>
              <Text strong style={{ color: PRIMARY_PURPLE }}>
                {new Date().toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </Text>
              <Text type="secondary" style={{ fontSize: 11, marginLeft: 4 }}>
                {new Date().toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </div>
          </Descriptions.Item>
          <Descriptions.Item label="Loan Type">
            <Text strong style={{ color: SECONDARY_BLUE }}>
              {formatLoanType(loanType)}
            </Text>
          </Descriptions.Item>
        </Descriptions>
        

      </Card>
    );
  };

  const renderDeferralDetailsCard = () => {
    const today = dayjs();
    const nextDueDisplay = nextDueDate ? dayjs(nextDueDate) : null;
    const daysSoughtInt = parseInt(daysSought) || 0;
    const daysUntilDue = nextDueDisplay ? nextDueDisplay.diff(today, 'day') : 0;
    
    return (
      <Card
        style={{
          marginBottom: 24,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
        title={
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              width: 4,
              height: 20,
              backgroundColor: ACCENT_LIME,
              marginRight: 12,
              borderRadius: 2
            }} />
            <Title level={4} style={{ color: PRIMARY_PURPLE, margin: 0 }}>
              Deferral Details
            </Title>
          </div>
        }
      >
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Text strong>Deferral Title</Text>
            <Input
              value={deferralTitle}
              onChange={(e) => setDeferralTitle(e.target.value)}
              placeholder="Enter deferral title"
              size="large"
              required
            />
          </Col>
          
          <Col span={12}>
            <Text strong>Loan Amount</Text>
            <Select
              value={loanAmount}
              onChange={setLoanAmount}
              style={{ width: "100%" }}
              size="large"
              placeholder="Select loan amount"
            >
              <Option value="below75">Below 75 million</Option>
              <Option value="above75">Above 75 million</Option>
            </Select>
          </Col>
          
          <Col span={12}>
            <Text strong>Deferral Type</Text>
            <Select
              value={deferralType}
              onChange={setDeferralType}
              style={{ width: "100%" }}
              size="large"
              placeholder="Select type"
            >
              <Option value="New">New</Option>
              <Option value="Extension">Extension</Option>
            </Select>
          </Col>
          
          {deferralType === "New" && (
            <>
              <Col span={12}>
                <Text strong>No. of Days Sought</Text>
                <Select
                  value={daysSought}
                  onChange={handleDaysSoughtChange}
                  style={{ width: "100%" }}
                  size="large"
                  placeholder="Select days"
                >
                  <Option value="10">10 days</Option>
                  <Option value="20">20 days</Option>
                  <Option value="30">30 days</Option>
                  <Option value="45">45 days</Option>
                </Select>
              </Col>
              
              <Col span={12}>
                <Text strong>Next Document Due Date</Text>
                <div style={{ position: "relative" }}>
                  <DatePicker
                    value={nextDueDate ? dayjs(nextDueDate) : null}
                    onChange={(date) => setNextDueDate(date ? date.format("YYYY-MM-DD") : "")}
                    style={{ width: "100%" }}
                    size="large"
                    format="DD/MM/YYYY"
                    disabled={!daysSought}
                  />
                  {daysSought && nextDueDate && (
                    <div style={{
                      position: "absolute",
                      right: 8,
                      top: "50%",
                      transform: "translateY(-50%)",
                      display: "flex",
                      alignItems: "center",
                      gap: 4
                    }}>
                      <Tag color="blue" style={{ fontSize: 11, margin: 0 }}>
                        Auto-calculated
                      </Tag>
                    </div>
                  )}
                </div>
                {!daysSought && (
                  <Text type="secondary" style={{ display: "block", marginTop: 4, fontSize: 12 }}>
                    Select "Days Sought" first to auto-calculate
                  </Text>
                )}
              </Col>
            </>
          )}
          
          {deferralType === "Extension" && (
            <>
              <Col span={12}>
                <Text strong>Original Due Date</Text>
                <DatePicker
                  value={originalDueDate ? dayjs(originalDueDate) : null}
                  onChange={(date) => {
                    const dateStr = date ? date.format("YYYY-MM-DD") : "";
                    setOriginalDueDate(dateStr);
                    
                    // If we have cumulative days, calculate next due date
                    if (cumulativeDeferredDays[0] > 0 && dateStr) {
                      calculateExtensionDueDate(cumulativeDeferredDays[0], dateStr);
                    }
                  }}
                  style={{ width: "100%" }}
                  size="large"
                  format="DD/MM/YYYY"
                />
              </Col>
              
              <Col span={12}>
                <Text strong>Next Document Due Date</Text>
                <div style={{ position: "relative" }}>
                  <DatePicker
                    value={nextDueDate ? dayjs(nextDueDate) : null}
                    onChange={(date) => setNextDueDate(date ? date.format("YYYY-MM-DD") : "")}
                    style={{ width: "100%" }}
                    size="large"
                    format="DD/MM/YYYY"
                    disabled={!originalDueDate || cumulativeDeferredDays[0] === 0}
                  />
                  {nextDueDate && (
                    <div style={{
                      position: "absolute",
                      right: 8,
                      top: "50%",
                      transform: "translateY(-50%)",
                      display: "flex",
                      alignItems: "center",
                      gap: 4
                    }}>
                      <Tag color="blue" style={{ fontSize: 11, margin: 0 }}>
                        Auto-calculated
                      </Tag>
                    </div>
                  )}
                </div>
                {!originalDueDate && (
                  <Text type="secondary" style={{ display: "block", marginTop: 4, fontSize: 12 }}>
                    Select "Original Due Date" first
                  </Text>
                )}
              </Col>
            </>
          )}
          
          {deferralType === "Extension" && (
            <Col span={24}>
              <Divider />
              <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
                <div style={{
                  width: 4,
                  height: 20,
                  backgroundColor: ACCENT_LIME,
                  marginRight: 12,
                  borderRadius: 2
                }} />
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Extension Details
                </Title>
              </div>
              
              <Table
                dataSource={previousDeferredDays.map((prev, idx) => ({
                  key: idx,
                  previousDeferredDays: prev,
                  daysSought: daysSoughtRows[idx],
                  cumulativeDays: cumulativeDeferredDays[idx],
                }))}
                columns={[
                  {
                    title: "Previous Deferred Days",
                    dataIndex: "previousDeferredDays",
                    render: (value, record, idx) => (
                      <Select
                        value={value}
                        onChange={(val) => {
                          const newPrev = [...previousDeferredDays];
                          newPrev[idx] = Number(val);
                          setPreviousDeferredDays(newPrev);
                          
                          const newCum = [...cumulativeDeferredDays];
                          newCum[idx] = newPrev[idx] + daysSoughtRows[idx];
                          setCumulativeDeferredDays(newCum);
                          
                          // Calculate next due date when values change
                          if (originalDueDate) {
                            calculateExtensionDueDate(newCum[idx], originalDueDate);
                          }
                        }}
                        style={{ width: "100%" }}
                        placeholder="Select days"
                      >
                        <Option value="10">10 days</Option>
                        <Option value="20">20 days</Option>
                        <Option value="30">30 days</Option>
                        <Option value="45">45 days</Option>
                      </Select>
                    ),
                  },
                  {
                    title: "Days Sought",
                    dataIndex: "daysSought",
                    render: (value, record, idx) => (
                      <Select
                        value={value}
                        onChange={(val) => {
                          const newDays = [...daysSoughtRows];
                          newDays[idx] = Number(val);
                          setDaysSoughtRows(newDays);
                          
                          const newCum = [...cumulativeDeferredDays];
                          newCum[idx] = previousDeferredDays[idx] + newDays[idx];
                          setCumulativeDeferredDays(newCum);
                          
                          // Calculate next due date when values change
                          if (originalDueDate) {
                            calculateExtensionDueDate(newCum[idx], originalDueDate);
                          }
                        }}
                        style={{ width: "100%" }}
                        placeholder="Select days"
                      >
                        <Option value="10">10 days</Option>
                        <Option value="20">20 days</Option>
                        <Option value="30">30 days</Option>
                        <Option value="45">45 days</Option>
                      </Select>
                    ),
                  },
                  {
                    title: "Cumulative Days",
                    dataIndex: "cumulativeDays",
                    render: (value) => (
                      <Input
                        value={value}
                        readOnly
                        style={{ 
                          background: "#fafafa", 
                          fontWeight: "bold",
                          color: value > 45 ? ERROR_RED : value > 30 ? WARNING_ORANGE : PRIMARY_BLUE
                        }}
                      />
                    ),
                  },
                ]}
                pagination={false}
                size="small"
              />
              
              <div style={{ marginTop: 16, fontSize: 12, color: "#666" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <InfoCircleOutlined />
                  <Text>Cumulative days auto-calculate and update the Next Document Due Date</Text>
                </div>
                {cumulativeDeferredDays[0] > 0 && originalDueDate && (
                  <div style={{ 
                    padding: 8, 
                    backgroundColor: "#f6ffed", 
                    borderRadius: 4,
                    marginTop: 8
                  }}>
                    <Text type="success">
                      Next Due Date will be: {nextDueDate ? dayjs(nextDueDate).format('DD MMMM YYYY') : 'Calculating...'}
                    </Text>
                  </div>
                )}
              </div>
            </Col>
          )}
          
          <Col span={24}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
                <div style={{
                  width: 4,
                  height: 20,
                  backgroundColor: ACCENT_LIME,
                  marginRight: 12,
                  borderRadius: 2
                }} />
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Document Name
                </Title>
              </div>
            </div>
            <DocumentPicker 
              selectedDocuments={selectedDocuments}
              setSelectedDocuments={setSelectedDocuments}
            />
          </Col>
          
          <Col span={24}>
            <Text strong>Deferral Description</Text>
            <TextArea
              value={deferralDescription}
              onChange={(e) => setDeferralDescription(e.target.value)}
              rows={4}
              placeholder="Enter reason for deferral..."
              required
            />
          </Col>
          
          <Col span={24}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
                <div style={{
                  width: 4,
                  height: 20,
                  backgroundColor: ACCENT_LIME,
                  marginRight: 12,
                  borderRadius: 2
                }} />
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Facility Details
                </Title>
              </div>
            </div>
            <FacilityTable 
              facilities={facilities}
              setFacilities={setFacilities}
            />
          </Col>
          
          <Col span={24}>
            <Text strong>DCL Number</Text>
            <Input
              value={dclNumber}
              onChange={(e) => setDclNumber(e.target.value)}
              placeholder="Enter DCL number"
              size="large"
              prefix={<FileTextOutlined />}
              required
            />
          </Col>
          
          <Col span={24}>
            <Card size="small" style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
                <div style={{
                  width: 4,
                  height: 20,
                  backgroundColor: ACCENT_LIME,
                  marginRight: 12,
                  borderRadius: 2
                }} />
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Mandatory: DCL Upload
                </Title>
              </div>
              <Upload
                disabled={!dclNumber}
                accept=".pdf,.PDF,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                beforeUpload={handleDCLUpload}
                fileList={[]}
                maxCount={1}
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />} disabled={!dclNumber}>
                  Upload DCL Document
                </Button>
              </Upload>
              
              {dclFile && (
                <div style={{ marginTop: 16 }}>
                  {renderDocumentItem(dclFile, true)}
                </div>
              )}
              
              {!dclNumber ? (
                <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
                  Please enter DCL number first
                </Text>
              ) : !dclFile ? (
                <Text type="secondary" style={{ display: "block", marginTop: 8, color: WARNING_ORANGE }}>
                  DCL document is required for submission
                </Text>
              ) : (
                <div>
                  <Text type="success" style={{ display: "block", marginTop: 8, fontSize: '12px' }}>
                    ✓ DCL document ready: {dclFile.name}
                  </Text>
                </div>
              )}
            </Card>
          </Col>
          
          <Col span={24}>
            <Card size="small">
              <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
                <div style={{
                  width: 4,
                  height: 20,
                  backgroundColor: ACCENT_LIME,
                  marginRight: 12,
                  borderRadius: 2
                }} />
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Additional Documents
                </Title>
              </div>
              <Upload
                accept=".pdf,.PDF,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                beforeUpload={handleAdditionalFileUpload}
                fileList={[]}
                multiple
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />}>
                  Upload Additional Documents
                </Button>
              </Upload>
              
              {additionalFiles.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  {additionalFiles.map((file, index) => (
                    <div key={file.uid || index}>
                      {renderDocumentItem(file)}
                    </div>
                  ))}
                  <div>
                    <Text type="success" style={{ display: "block", marginTop: 8, fontSize: '12px' }}>
                      ✓ {additionalFiles.length} additional document{additionalFiles.length !== 1 ? 's' : ''} ready
                    </Text>
                  </div>
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </Card>
    );
  };

  // ----------------------
  // APPROVER SIDEBAR
  // ----------------------
  const renderApproverSidebar = () => (
    <Card
      style={{
        height: "calc(100vh - 48px)",
        position: "sticky",
        top: 24,
        borderRadius: 8,
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        display: "flex",
        flexDirection: "column",
        width: "100%",
      }}
      bodyStyle={{
        padding: "20px",
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        width: "100%"
      }}
    >
      <div style={{
        flex: 1,
        overflowY: "auto",
        overflowX: "hidden",
        paddingRight: "12px",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        maxHeight: "calc(100vh - 140px)"
      }}>
        <ApproverSelector
          approvers={approvers}
          updateApprover={updateApprover}
          addApprover={addApprover}
          removeApprover={removeApprover}
          onSubmitDeferral={handleSubmitDeferral}
          isSubmitting={isSubmitting}
          onCancel={() => {
            if (typeof onCancel === 'function') return onCancel();
            return navigate('/rm/deferrals/pending');
          }}
          loanAmount={loanAmount}
          selectedDocuments={selectedDocuments}
        />
      </div>
      
      {/* Email sending indicator */}
      {isSendingEmail && (
        <div style={{
          padding: "12px",
          backgroundColor: "#e6f7ff",
          borderRadius: 4,
          marginTop: 12,
          borderLeft: `3px solid ${PRIMARY_BLUE}`
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <MailOutlined style={{ color: PRIMARY_BLUE }} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Sending email notification to approver...
            </Text>
          </div>
        </div>
      )}
      
      <style>
        {`
          div[style*="overflow-y: auto"]::-webkit-scrollbar {
            width: 8px;
          }
          
          div[style*="overflow-y: auto"]::-webkit-scrollbar-track {
            background: #f5f5f5;
            border-radius: 4px;
          }
          
          div[style*="overflow-y: auto"]::-webkit-scrollbar-thumb {
            background: #b8b8b8;
            border-radius: 4px;
          }
          
          div[style*="overflow-y: auto"]::-webkit-scrollbar-thumb:hover {
            background: #999999;
          }
          
          div[style*="overflow-y: auto"] {
            scrollbar-width: thin;
            scrollbar-color: #b8b8b8 #f5f5f5;
          }
          
          .approver-selector-container {
            display: flex;
            flex-direction: column;
            min-height: 100%;
            width: 100%;
          }
          
          .approver-selector-container .ant-select {
            width: 100% !important;
          }
          
          .approver-selector-container .ant-select-dropdown {
            min-width: 400px !important;
          }
        `}
      </style>
    </Card>
  );

  // ----------------------
  // RENDER LOGIC
  // ----------------------
  if (!isCustomerFetched) {
    return (
      <div style={{ padding: 24 }}>
        <Card
          style={{
            maxWidth: 600,
            margin: "100px auto",
            textAlign: "center",
            borderRadius: 12,
            boxShadow: "0 4px 20px rgba(43, 28, 103, 0.1)",
            borderTop: `4px solid ${ACCENT_LIME}`,
          }}
        >
          <BankOutlined style={{ fontSize: 64, color: PRIMARY_PURPLE, marginBottom: 24 }} />
          
          <Title level={3} style={{ color: PRIMARY_PURPLE, marginBottom: 8 }}>
            Start New Deferral Request
          </Title>
          
          <Text type="secondary" style={{ display: "block", marginBottom: 32, fontSize: 16 }}>
            Please search for a customer to begin the deferral request process
          </Text>
          
          {showSearchForm ? (
            renderCustomerSearchForm()
          ) : (
            <Button
              type="primary"
              size="large"
              icon={<SearchOutlined />}
              onClick={() => setShowSearchForm(true)}
              loading={isFetching}
              style={{
                backgroundColor: PRIMARY_PURPLE,
                borderColor: PRIMARY_PURPLE,
                height: 48,
                fontSize: 16,
                padding: "0 32px",
              }}
            >
              {isFetching ? "Searching..." : "Search Customer"}
            </Button>
          )}
          
          <div style={{ marginTop: 24 }}>
            <Button
              type="default"
              onClick={() => {
                if (typeof onCancel === 'function') return onCancel();
                navigate('/rm/deferrals/pending');
              }}
              style={{ marginTop: 16 }}
            >
              ← Back to My Deferrals
            </Button>
          </div>
          
          {/* Email feature note */}
          <div style={{
            marginTop: 24,
            padding: 12,
            backgroundColor: "#f6ffed",
            borderRadius: 4,
            fontSize: 12
          }}>
          
            <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
              <MailOutlined style={{ color: SUCCESS_GREEN }} />
              <Text type="secondary">
                New: Email notifications will be sent to approvers upon submission
              </Text>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[24, 0]}>
        <Col span={16}>
          {renderCustomerInfoCard()}
          {renderDeferralDetailsCard()}
        </Col>
        
        <Col span={8}>
          {renderApproverSidebar()}
        </Col>
      </Row>
    </div>
  );
}