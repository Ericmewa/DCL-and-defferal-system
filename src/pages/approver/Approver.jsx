import React, { useState, useEffect } from "react";
import { useSelector } from 'react-redux';
import {
  Card,
  Row,
  Col,
  Button,
  Input,
  Select,
  DatePicker,
  Table,
  Tag,
  Divider,
  Typography,
  Modal,
  message,
  Descriptions,
  Space,
  Upload,
  Form,
  InputNumber,
  Tooltip,
  List,
  Avatar,
  Badge,
  Alert,
  Steps,
  Statistic
} from "antd";
import {
  SearchOutlined,
  UserOutlined,
  FileTextOutlined,
  UploadOutlined,
  BankOutlined,
  CalendarOutlined,
  FileOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FileImageOutlined,
  InfoCircleOutlined,
  MailOutlined,
  DownloadOutlined,
  ArrowRightOutlined,
  CheckOutlined,
  FormOutlined
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useParams, useNavigate, useLocation } from "react-router-dom";

// Theme colors
const PRIMARY_PURPLE = "#2B1C67";
const PRIMARY_BLUE = "#164679";
const ACCENT_LIME = "#b5d334";
const SUCCESS_GREEN = "#52c41a";
const ERROR_RED = "#ff4d4f";
const WARNING_ORANGE = "#faad14";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;
const { Step } = Steps;

// MOCK DATA for approver review
const MOCK_APPROVER_REVIEW_DATA = {
  _id: "1",
  deferralNumber: "DEF-2024-001",
  dclNo: "DCL-2024-015",
  customerNumber: "12345",
  customerName: "ERIC MEWA",
  businessName: "MEWA AND SONS LIMITED",
  accountNumber: "1234567890",
  accountType: "Business Current",
  loanType: "Asset Finance",
  deferralTitle: "Bank Statements Deferral",
  deferralType: "New",
  status: "deferral_requested",
  daysSought: 30,
  requestedExpiry: "2025-02-05T23:59:59Z",
  nextDueDate: "2025-02-05",
  originalDueDate: "2025-01-05",
  previousDeferredDays: [0],
  daysSoughtRows: [30],
  cumulativeDeferredDays: [30],
  dclNumber: "DCL-2024-015",
  loanAmount: "above75",
  deferralDescription: "Customer awaiting CBE clearance and bank statement generation for Q4 2024. The statements are expected to be available by end of month after the quarterly audit completion.",
  
  // Facilities data
  facilities: [
    { type: "Term Loan", sanctioned: 50000000, balance: 30000000, headroom: 20000000 },
    { type: "Overdraft Facility", sanctioned: 10000000, balance: 5000000, headroom: 5000000 }
  ],
  
  // Selected documents
  selectedDocuments: [
    { name: "Offer Letter (new facilities)", type: "Primary", category: "Non-Allowable" },
    { name: "Board Resolutions by borrowers and guarantors", type: "Primary", category: "Non-Allowable" }
  ],
  
  // Approver flow
  approverFlow: [
    "Eric Ouma",
    "Annastacia Muchau", 
    "Cynthia Cherono"
  ],
  
  // Current approver (this would be the logged-in approver)
  currentApprover: "Eric Ouma",
  currentApproverIndex: 0,
  
  // Files
  dclFile: { name: "dcl_document.pdf", size: "2.4 MB", type: "pdf", url: "#" },
  additionalFiles: [
    { name: "customer_email.pdf", size: "1.2 MB", type: "pdf", url: "#" },
    { name: "supporting_docs.docx", size: "850 KB", type: "word", url: "#" }
  ],
  
  // History/comments
  history: [
    { 
      action: "Requested", 
      user: "Sarah Johnson (RM)",
      date: "2025-01-05T09:30:00Z", 
      notes: "Deferral request submitted",
      comment: "Customer awaiting CBE clearance and bank statement generation for Q4 2024. The statements are expected to be available by end of month after the quarterly audit completion.",
      userRole: "RM"
    },
    { 
      action: "Assigned", 
      user: "System", 
      date: "2025-01-05T09:35:00Z", 
      notes: "Assigned to Eric Ouma (Head of Business Segment)",
      userRole: "System"
    }
  ],
  
  // Created by
  createdBy: "Sarah Johnson",
  createdByRole: "Relationship Manager",
  createdByEmployeeId: "EMP00123",
  createdAt: "2025-01-05T09:30:00Z",
  updatedAt: "2025-01-05T09:30:00Z",
  
  // Matrix info
  matrixType: "primary_above75",
  matrixDisplayName: "Primary Documents (Above 75M)"
};

export default function ApproverReviewPage() {
  const { deferralId } = useParams();
  const navigate = useNavigate();
  const { user: authUser } = useSelector((state) => state.auth || {});
  const [deferralData, setDeferralData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Debug logging to help diagnose public link behavior
  const location = useLocation();

  useEffect(() => {
    console.info('[ApproverReviewPage] mounted with deferralId:', deferralId, 'authUser:', authUser ? { id: authUser.id, name: authUser.name } : null, 'location:', location?.pathname);
    if (!authUser) {
      console.info('[ApproverReviewPage] No auth user - page reachable without login (public mode)');
    }
  }, [deferralId, authUser, location]);

  const isPublicView = location?.pathname?.startsWith('/public/approver/review');
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Load deferral data
  useEffect(() => {
    const fetchDeferralData = async () => {
      setLoading(true);
      try {
        // In real app, fetch by deferralId from API
        // For now, use mock data
        setTimeout(() => {
          setDeferralData(MOCK_APPROVER_REVIEW_DATA);
          setLoading(false);
        }, 500);
      } catch (error) {
        message.error("Failed to load deferral data");
        setLoading(false);
      }
    };
    
    fetchDeferralData();
  }, [deferralId]);
  
  // Format loan type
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
    
    return loanTypeMap[loanType?.toLowerCase()] || 
           loanType?.charAt(0).toUpperCase() + loanType?.slice(1);
  };
  
  // Get file icon
  const getFileIcon = (fileName) => {
    const extension = fileName?.split('.').pop().toLowerCase();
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
  
  // Handle file view
  const handleViewDocument = (file) => {
    if (file && file.url) {
      window.open(file.url, '_blank');
      message.info(`Opening ${file.name}`);
    }
  };
  
  // Handle file download
  const handleDownloadDocument = (file) => {
    if (file && file.url) {
      const link = document.createElement('a');
      link.href = file.url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      message.success(`Downloading ${file.name}...`);
    }
  };
  
  // Handle approve
  const handleApprove = () => {
    setIsSubmitting(true);
    
    // Simulate API call
    setTimeout(() => {
      // Add to history
      const newHistoryEntry = {
        action: "Approved",
        user: "Eric Ouma (Head of Business Segment)",
        date: new Date().toISOString(),
        notes: "Deferral approved and forwarded to next approver",
        comment: newComment || "Deferral request approved as per policy.",
        userRole: "Head of Business Segment"
      };
      
      setDeferralData(prev => ({
        ...prev,
        history: [...prev.history, newHistoryEntry],
        currentApproverIndex: prev.currentApproverIndex + 1,
        currentApprover: prev.approverFlow[prev.currentApproverIndex + 1] || "Completed",
        status: prev.currentApproverIndex + 1 >= prev.approverFlow.length ? "deferral_approved" : "deferral_requested"
      }));
      
      setIsSubmitting(false);
      setApproveModalVisible(false);
      setNewComment("");
      
      if (deferralData.currentApproverIndex + 1 >= deferralData.approverFlow.length) {
        message.success("Deferral fully approved! The request has been completed.");
      } else {
        message.success(`Deferral approved! Forwarded to ${deferralData.approverFlow[deferralData.currentApproverIndex + 1]}`);
      }
    }, 1500);
  };
  
  // Handle reject
  const handleReject = () => {
    setIsSubmitting(true);
    
    // Simulate API call
    setTimeout(() => {
      const newHistoryEntry = {
        action: "Rejected",
        user: "Eric Ouma (Head of Business Segment)",
        date: new Date().toISOString(),
        notes: "Deferral request rejected",
        comment: newComment || "Deferral request rejected as per policy.",
        userRole: "Head of Business Segment"
      };
      
      setDeferralData(prev => ({
        ...prev,
        history: [...prev.history, newHistoryEntry],
        status: "deferral_rejected"
      }));
      
      setIsSubmitting(false);
      setRejectModalVisible(false);
      setNewComment("");
      
      message.success("Deferral request rejected successfully");
    }, 1500);
  };
  
  // Handle add comment
  const handleAddComment = () => {
    if (!newComment.trim()) {
      message.warning("Please enter a comment");
      return;
    }
    
    const newHistoryEntry = {
      action: "Comment Added",
      user: "Eric Ouma (Head of Business Segment)",
      date: new Date().toISOString(),
      notes: "Additional comment added by approver",
      comment: newComment,
      userRole: "Head of Business Segment"
    };
    
    setDeferralData(prev => ({
      ...prev,
      history: [...prev.history, newHistoryEntry]
    }));
    
    setCommentModalVisible(false);
    setNewComment("");
    message.success("Comment added successfully");
  };
  
  // Get status config
  const getStatusConfig = (status) => {
    switch (status) {
      case 'deferral_requested':
        return { 
          color: WARNING_ORANGE, 
          icon: <ClockCircleOutlined />, 
          label: 'Pending Review',
          badgeColor: WARNING_ORANGE
        };
      case 'deferral_approved':
        return { 
          color: SUCCESS_GREEN, 
          icon: <CheckCircleOutlined />, 
          label: 'Approved',
          badgeColor: SUCCESS_GREEN
        };
      case 'deferral_rejected':
        return { 
          color: ERROR_RED, 
          icon: <CloseCircleOutlined />, 
          label: 'Rejected',
          badgeColor: ERROR_RED
        };
      default:
        return { 
          color: '#d9d9d9', 
          label: status, 
          badgeColor: '#d9d9d9'
        };
    }
  };
  
  // Render file list item
  const renderFileItem = (file, index) => {
    return (
      <div key={index} style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        border: '1px solid #f0f0f0',
        borderRadius: '6px',
        marginBottom: '8px',
        backgroundColor: '#fafafa'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {getFileIcon(file.name)}
          <div>
            <Text strong style={{ display: 'block', fontSize: '13px' }}>
              {file.name}
            </Text>
            <Text type="secondary" style={{ fontSize: '11px' }}>
              {file.size} • Uploaded: {dayjs(file.uploadDate || new Date()).format('DD MMM YYYY')}
            </Text>
          </div>
        </div>
        <Space>
          <Tooltip title="View document">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: PRIMARY_BLUE }} />}
              onClick={() => handleViewDocument(file)}
            />
          </Tooltip>
          <Tooltip title="Download document">
            <Button
              type="text"
              size="small"
              icon={<DownloadOutlined style={{ color: SUCCESS_GREEN }} />}
              onClick={() => handleDownloadDocument(file)}
            />
          </Tooltip>
        </Space>
      </div>
    );
  };
  
  // Render comment history
  const CommentHistory = () => {
    if (!deferralData?.history || deferralData.history.length === 0) {
      return <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>No comments yet</div>;
    }
    
    return (
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        <List
          dataSource={deferralData.history}
          itemLayout="vertical"
          renderItem={(item, index) => (
            <List.Item key={index}>
              <List.Item.Meta
                avatar={
                  <Avatar 
                    icon={<UserOutlined />} 
                    style={{ 
                      backgroundColor: item.userRole === 'RM' ? PRIMARY_PURPLE : 
                                      item.userRole === 'System' ? '#666' : PRIMARY_BLUE 
                    }}
                  />
                }
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <Text strong>{item.user}</Text>
                      <Tag 
                        color={item.userRole === 'RM' ? 'purple' : 
                               item.userRole === 'System' ? 'default' : 'blue'}
                        style={{ marginLeft: 8, fontSize: 10 }}
                      >
                        {item.userRole}
                      </Tag>
                    </div>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {dayjs(item.date).format('DD MMM YYYY HH:mm')}
                    </Text>
                  </div>
                }
                description={
                  <div>
                    <div style={{ 
                      fontSize: 12, 
                      fontWeight: 500, 
                      color: PRIMARY_BLUE,
                      marginBottom: 4
                    }}>
                      {item.action}
                    </div>
                    {item.comment && (
                      <div style={{ 
                        backgroundColor: '#f5f5f5', 
                        padding: 12, 
                        borderRadius: 6,
                        marginTop: 8,
                        borderLeft: `3px solid ${ACCENT_LIME}`
                      }}>
                        <Text>{item.comment}</Text>
                      </div>
                    )}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </div>
    );
  };
  
  // Loading state
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <Title level={3} style={{ color: PRIMARY_BLUE }}>Loading Deferral Request...</Title>
          <Text type="secondary">Fetching deferral details</Text>
        </Card>
      </div>
    );
  }
  
  // No data state
  if (!deferralData) {
    return (
      <div style={{ padding: 24 }}>
        {isPublicView && (
          <Alert message="Public view: this page is accessible without logging in." type="info" style={{ marginBottom: 16 }} />
        )}
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <CloseCircleOutlined style={{ fontSize: 48, color: ERROR_RED, marginBottom: 16 }} />
          <Title level={3}>Deferral Not Found</Title>
          <Text type="secondary">The deferral request you're looking for doesn't exist or you don't have access.</Text>
          <Button 
            type="primary" 
            onClick={() => navigate('/approver/dashboard')}
            style={{ marginTop: 20 }}
          >
            Go to Dashboard
          </Button>
        </Card>
      </div>
    );
  }
  
  const statusConfig = getStatusConfig(deferralData.status);
  const isLastApprover = deferralData.currentApproverIndex >= deferralData.approverFlow.length - 1;
  const nextApprover = isLastApprover ? "Completion" : deferralData.approverFlow[deferralData.currentApproverIndex + 1];
  
  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <Card
        style={{
          marginBottom: 24,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          borderLeft: `4px solid ${statusConfig.badgeColor}`
        }}
        bodyStyle={{ padding: 16 }}
      >
        <Row justify="space-between" align="middle">
          <Col>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Badge 
                color={statusConfig.badgeColor} 
                text={
                  <Title level={3} style={{ margin: 0, color: PRIMARY_BLUE }}>
                    Deferral Review: {deferralData.deferralNumber}
                  </Title>
                }
              />
              <Tag color={statusConfig.color} icon={statusConfig.icon}>
                {statusConfig.label}
              </Tag>
            </div>
            <div style={{ marginTop: 8 }}>
              <Text type="secondary">
                Requested by: {deferralData.createdBy} ({deferralData.createdByRole}) • 
                Created: {dayjs(deferralData.createdAt).format('DD MMM YYYY HH:mm')}
              </Text>
            </div>
          </Col>
          <Col>
            <Button
              type="default"
              onClick={() => navigate('/approver/dashboard')}
              style={{ marginRight: 8 }}
            >
              Back to Dashboard
            </Button>
            <Button
              type="primary"
              icon={<FormOutlined />}
              onClick={() => setCommentModalVisible(true)}
              style={{ backgroundColor: PRIMARY_BLUE, borderColor: PRIMARY_BLUE }}
            >
              Add Comment
            </Button>
          </Col>
        </Row>
      </Card>
      
      {/* Approval Flow Steps */}
      <Card
        style={{
          marginBottom: 24,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
            <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
              Approval Flow
            </Title>
          </div>
        }
      >
        <Steps 
          current={deferralData.currentApproverIndex}
          size="small"
          labelPlacement="vertical"
        >
          {deferralData.approverFlow.map((approver, index) => (
            <Step 
              key={index}
              title={approver}
              description={
                index === deferralData.currentApproverIndex ? (
                  <Text type="secondary" style={{ fontSize: 11 }}>Current</Text>
                ) : index < deferralData.currentApproverIndex ? (
                  <Text type="success" style={{ fontSize: 11 }}>✓ Completed</Text>
                ) : (
                  <Text type="secondary" style={{ fontSize: 11 }}>Pending</Text>
                )
              }
              icon={
                index < deferralData.currentApproverIndex ? (
                  <CheckCircleOutlined style={{ color: SUCCESS_GREEN }} />
                ) : index === deferralData.currentApproverIndex ? (
                  <ClockCircleOutlined style={{ color: WARNING_ORANGE }} />
                ) : (
                  <UserOutlined style={{ color: '#d9d9d9' }} />
                )
              }
            />
          ))}
        </Steps>
        
        <div style={{ 
          marginTop: 24, 
          padding: 16, 
          backgroundColor: '#f6ffed', 
          borderRadius: 6,
          border: '1px solid #b7eb8f'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <InfoCircleOutlined style={{ color: SUCCESS_GREEN }} />
            <div>
              <Text strong style={{ color: PRIMARY_BLUE }}>
                Your Action Required ({deferralData.currentApprover})
              </Text>
              <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
                {isLastApprover 
                  ? "You are the final approver. Your decision will complete this deferral request."
                  : `If you approve, this deferral will be forwarded to ${nextApprover} for review.`
                }
              </div>
            </div>
          </div>
        </div>
      </Card>
      
      <Row gutter={[24, 24]}>
        {/* Left Column - Deferral Details */}
        <Col span={16}>
          {/* Customer & Basic Info */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Customer & Deferral Information
                </Title>
              </div>
            }
          >
            <Descriptions size="middle" column={{ xs: 1, sm: 2, lg: 3 }} bordered>
              <Descriptions.Item label="Customer Name" span={1}>
                <Text strong style={{ color: PRIMARY_PURPLE }}>
                  {deferralData.customerName}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Business Name" span={1}>
                {deferralData.businessName}
              </Descriptions.Item>
              <Descriptions.Item label="Customer Number" span={1}>
                {deferralData.customerNumber}
              </Descriptions.Item>
              <Descriptions.Item label="Loan Type" span={1}>
                <Tag color="blue" style={{ fontWeight: 500 }}>
                  {formatLoanType(deferralData.loanType)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Deferral Type" span={1}>
                <Tag color={deferralData.deferralType === 'New' ? 'green' : 'orange'} style={{ fontWeight: 500 }}>
                  {deferralData.deferralType}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Loan Amount" span={1}>
                <Tag color={deferralData.loanAmount === 'above75' ? 'red' : 'blue'} style={{ fontWeight: 500 }}>
                  {deferralData.loanAmount === 'above75' ? 'Above 75M' : 'Below 75M'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="DCL Number" span={1}>
                <Text strong style={{ color: PRIMARY_PURPLE }}>
                  {deferralData.dclNo}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Days Sought" span={1}>
                <div style={{ 
                  fontWeight: "bold",
                  color: deferralData.daysSought > 45 ? ERROR_RED : 
                         deferralData.daysSought > 30 ? WARNING_ORANGE : PRIMARY_BLUE,
                }}>
                  {deferralData.daysSought} days
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="Next Due Date" span={1}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CalendarOutlined />
                  <Text strong>{dayjs(deferralData.nextDueDate).format('DD MMMM YYYY')}</Text>
                </div>
              </Descriptions.Item>
              {deferralData.deferralType === 'Extension' && (
                <>
                  <Descriptions.Item label="Original Due Date" span={1}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CalendarOutlined />
                      <Text>{dayjs(deferralData.originalDueDate).format('DD MMMM YYYY')}</Text>
                    </div>
                  </Descriptions.Item>
                  <Descriptions.Item label="Cumulative Days" span={1}>
                    <div style={{ 
                      fontWeight: "bold",
                      color: deferralData.cumulativeDeferredDays[0] > 45 ? ERROR_RED : 
                             deferralData.cumulativeDeferredDays[0] > 30 ? WARNING_ORANGE : PRIMARY_BLUE,
                    }}>
                      {deferralData.cumulativeDeferredDays[0]} days
                    </div>
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>
          </Card>
          
          {/* Deferral Description */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  RM's Reason for Deferral
                </Title>
              </div>
            }
          >
            <div style={{
              padding: 16,
              backgroundColor: '#f8f9fa',
              borderRadius: 6,
              borderLeft: `3px solid ${PRIMARY_BLUE}`
            }}>
              <Paragraph style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                {deferralData.deferralDescription}
              </Paragraph>
            </div>
          </Card>
          
          {/* Selected Documents */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Selected Documents ({deferralData.selectedDocuments?.length || 0})
                </Title>
              </div>
            }
          >
            {deferralData.selectedDocuments && deferralData.selectedDocuments.length > 0 ? (
              <Table
                dataSource={deferralData.selectedDocuments}
                columns={[
                  {
                    title: "Document Name",
                    dataIndex: "name",
                    key: "name",
                    width: '60%',
                    render: (text) => (
                      <Text style={{ fontSize: 13 }}>{text}</Text>
                    )
                  },
                  {
                    title: "Type",
                    dataIndex: "type",
                    key: "type",
                    width: '20%',
                    render: (type) => (
                      <Tag 
                        color={type === 'Primary' ? 'purple' : 'orange'}
                        style={{ fontWeight: 500 }}
                      >
                        {type}
                      </Tag>
                    )
                  },
                  {
                    title: "Category",
                    dataIndex: "category",
                    key: "category",
                    width: '20%',
                    render: (category) => (
                      <Tag 
                        color={category === 'Allowable' ? 'green' : 'red'}
                        style={{ fontWeight: 500 }}
                      >
                        {category}
                      </Tag>
                    )
                  }
                ]}
                pagination={false}
                size="small"
                rowKey={(record, index) => index}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>
                No documents selected
              </div>
            )}
          </Card>
          
          {/* Facility Details */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Facility Details
                </Title>
              </div>
            }
          >
            {deferralData.facilities && deferralData.facilities.length > 0 ? (
              <Table
                dataSource={deferralData.facilities}
                columns={[
                  {
                    title: "Facility Type",
                    dataIndex: "type",
                    key: "type",
                    width: '40%',
                    render: (text) => (
                      <Text style={{ fontWeight: 500 }}>{text}</Text>
                    )
                  },
                  {
                    title: "Sanctioned Limit (KES '000)",
                    dataIndex: "sanctioned",
                    key: "sanctioned",
                    align: 'right',
                    width: '20%',
                    render: (value) => (
                      <Text>{(value/1000).toLocaleString()}</Text>
                    )
                  },
                  {
                    title: "Balance (KES '000)",
                    dataIndex: "balance",
                    key: "balance",
                    align: 'right',
                    width: '20%',
                    render: (value) => (
                      <Text>{(value/1000).toLocaleString()}</Text>
                    )
                  },
                  {
                    title: "Headroom (KES '000)",
                    dataIndex: "headroom",
                    key: "headroom",
                    align: 'right',
                    width: '20%',
                    render: (value) => (
                      <Tag
                        color={value < 0 ? "red" : value === 0 ? "orange" : "green"}
                        style={{ fontWeight: "bold" }}
                      >
                        {(value/1000).toLocaleString()}
                      </Tag>
                    )
                  }
                ]}
                pagination={false}
                size="small"
                rowKey={(record, index) => index}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>
                No facility details provided
              </div>
            )}
          </Card>
          
          {/* Comment History */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Comment History
                </Title>
              </div>
            }
            extra={
              <Button
                type="text"
                icon={<FormOutlined />}
                onClick={() => setCommentModalVisible(true)}
              >
                Add Comment
              </Button>
            }
          >
            <CommentHistory />
          </Card>
        </Col>
        
        {/* Right Column - Documents & Actions */}
        <Col span={8}>
          {/* Document Uploads */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Uploaded Documents
                </Title>
              </div>
            }
          >
            {/* DCL Document */}
            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>
                DCL Document (Mandatory)
              </Text>
              {deferralData.dclFile ? (
                renderFileItem(deferralData.dclFile, 'dcl')
              ) : (
                <div style={{ 
                  padding: 16, 
                  textAlign: 'center', 
                  border: '1px dashed #d9d9d9',
                  borderRadius: 6,
                  color: '#999'
                }}>
                  No DCL document uploaded
                </div>
              )}
            </div>
            
            {/* Additional Documents */}
            <div>
              <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>
                Additional Documents ({deferralData.additionalFiles?.length || 0})
              </Text>
              {deferralData.additionalFiles && deferralData.additionalFiles.length > 0 ? (
                <div>
                  {deferralData.additionalFiles.map((file, index) => (
                    <div key={index}>
                      {renderFileItem(file, index)}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ 
                  padding: 16, 
                  textAlign: 'center', 
                  border: '1px dashed #d9d9d9',
                  borderRadius: 6,
                  color: '#999'
                }}>
                  No additional documents uploaded
                </div>
              )}
            </div>
          </Card>
          
          {/* Matrix Info */}
          <Card
            style={{
              marginBottom: 24,
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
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
                <Title level={4} style={{ color: PRIMARY_BLUE, margin: 0 }}>
                  Approval Matrix Applied
                </Title>
              </div>
            }
          >
            <div style={{ 
              padding: 16, 
              backgroundColor: '#f0f7ff', 
              borderRadius: 6,
              border: `1px solid ${PRIMARY_BLUE}20`
            }}>
              <div style={{ marginBottom: 12 }}>
                <Text strong style={{ color: PRIMARY_PURPLE, fontSize: 14 }}>
                  {deferralData.matrixDisplayName}
                </Text>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  Based on: {formatLoanType(deferralData.loanType)} • 
                  Loan Amount: {deferralData.loanAmount === 'above75' ? 'Above 75M' : 'Below 75M'}
                </div>
              </div>
              
              <div style={{ marginTop: 16 }}>
                <Text strong style={{ fontSize: 12, color: PRIMARY_BLUE }}>
                  Required Approval Flow:
                </Text>
                <div style={{ marginTop: 8 }}>
                  {deferralData.approverFlow.map((approver, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      marginBottom: 8,
                      padding: '8px 12px',
                      backgroundColor: index === deferralData.currentApproverIndex ? '#e6f7ff' : 
                                      index < deferralData.currentApproverIndex ? '#f6ffed' : '#fafafa',
                      borderRadius: 4,
                      borderLeft: `3px solid ${
                        index < deferralData.currentApproverIndex ? SUCCESS_GREEN :
                        index === deferralData.currentApproverIndex ? WARNING_ORANGE : '#d9d9d9'
                      }`
                    }}>
                      <div style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        backgroundColor: index < deferralData.currentApproverIndex ? SUCCESS_GREEN :
                                        index === deferralData.currentApproverIndex ? WARNING_ORANGE : '#d9d9d9',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        fontWeight: 'bold',
                        marginRight: 8
                      }}>
                        {index < deferralData.currentApproverIndex ? '✓' : index + 1}
                      </div>
                      <div>
                        <Text style={{ 
                          fontSize: 12,
                          fontWeight: index === deferralData.currentApproverIndex ? 600 : 400
                        }}>
                          {approver}
                        </Text>
                        {index === deferralData.currentApproverIndex && (
                          <div style={{ fontSize: 10, color: WARNING_ORANGE, marginTop: 2 }}>
                            Current - Your Turn
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
          
          {/* Action Buttons */}
          <Card
            style={{
              borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              position: 'sticky',
              top: 24
            }}
            bodyStyle={{ padding: 0 }}
          >
            <div style={{ padding: 24 }}>
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <Title level={4} style={{ color: PRIMARY_BLUE, marginBottom: 8 }}>
                  Your Decision
                </Title>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {isLastApprover 
                    ? "As the final approver, your decision will complete this deferral process."
                    : `Your approval will forward this to ${nextApprover}`
                  }
                </Text>
              </div>
              
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  size="large"
                  block
                  icon={<CheckCircleOutlined />}
                  onClick={() => setApproveModalVisible(true)}
                  style={{
                    backgroundColor: SUCCESS_GREEN,
                    borderColor: SUCCESS_GREEN,
                    height: 50,
                    fontSize: 15,
                    fontWeight: 'bold'
                  }}
                  disabled={deferralData.status !== 'deferral_requested'}
                >
                  {isLastApprover ? 'Approve & Complete' : 'Approve & Forward'}
                  {!isLastApprover && <ArrowRightOutlined style={{ marginLeft: 8 }} />}
                </Button>
                
                <Button
                  danger
                  size="large"
                  block
                  icon={<CloseCircleOutlined />}
                  onClick={() => setRejectModalVisible(true)}
                  style={{
                    height: 50,
                    fontSize: 15,
                    fontWeight: 'bold'
                  }}
                  disabled={deferralData.status !== 'deferral_requested'}
                >
                  Reject Deferral
                </Button>
                
                <Button
                  type="default"
                  size="large"
                  block
                  icon={<FormOutlined />}
                  onClick={() => setCommentModalVisible(true)}
                  style={{
                    height: 44,
                    fontSize: 14
                  }}
                >
                  Add Comment
                </Button>
              </Space>
              
              {deferralData.status !== 'deferral_requested' && (
                <Alert
                  message="Decision Already Made"
                  description={
                    deferralData.status === 'deferral_approved' 
                      ? "This deferral has already been approved."
                      : "This deferral has been rejected."
                  }
                  type="info"
                  showIcon
                  style={{ marginTop: 16 }}
                />
              )}
            </div>
          </Card>
        </Col>
      </Row>
      
      {/* Approve Modal */}
      <Modal
        title={
          <div style={{ color: PRIMARY_BLUE }}>
            <CheckCircleOutlined style={{ color: SUCCESS_GREEN, marginRight: 8 }} />
            {isLastApprover ? 'Approve & Complete Deferral' : 'Approve & Forward to Next Approver'}
          </div>
        }
        open={approveModalVisible}
        onCancel={() => {
          setApproveModalVisible(false);
          setNewComment("");
        }}
        footer={[
          <Button 
            key="cancel" 
            onClick={() => {
              setApproveModalVisible(false);
              setNewComment("");
            }}
          >
            Cancel
          </Button>,
          <Button 
            key="approve" 
            type="primary"
            loading={isSubmitting}
            onClick={handleApprove}
            style={{ backgroundColor: SUCCESS_GREEN, borderColor: SUCCESS_GREEN }}
          >
            {isSubmitting ? 'Processing...' : (isLastApprover ? 'Approve & Complete' : 'Approve & Forward')}
          </Button>
        ]}
      >
        <div style={{ padding: '16px 0' }}>
          <Alert
            message="Confirmation Required"
            description={
              isLastApprover 
                ? "You are about to approve and complete this deferral request. This action cannot be undone."
                : `You are about to approve this deferral and forward it to ${nextApprover} for review.`
            }
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          
          <Form.Item label="Add Comment (Optional)">
            <TextArea
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add your comments about this approval..."
              maxLength={500}
              showCount
            />
          </Form.Item>
          
          <div style={{ fontSize: 12, color: '#666', marginTop: 16 }}>
            <InfoCircleOutlined style={{ marginRight: 4 }} />
            Your approval will be recorded in the comment history.
          </div>
        </div>
      </Modal>
      
      {/* Reject Modal */}
      <Modal
        title={
          <div style={{ color: PRIMARY_BLUE }}>
            <CloseCircleOutlined style={{ color: ERROR_RED, marginRight: 8 }} />
            Reject Deferral Request
          </div>
        }
        open={rejectModalVisible}
        onCancel={() => {
          setRejectModalVisible(false);
          setNewComment("");
        }}
        footer={[
          <Button 
            key="cancel" 
            onClick={() => {
              setRejectModalVisible(false);
              setNewComment("");
            }}
          >
            Cancel
          </Button>,
          <Button 
            key="reject" 
            danger
            loading={isSubmitting}
            onClick={handleReject}
          >
            {isSubmitting ? 'Processing...' : 'Reject Deferral'}
          </Button>
        ]}
      >
        <div style={{ padding: '16px 0' }}>
          <Alert
            message="Warning: Rejection Action"
            description="You are about to reject this deferral request. This action cannot be undone and will notify the Relationship Manager."
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
          
          <Form.Item label="Reason for Rejection (Required)">
            <TextArea
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Please provide the reason for rejecting this deferral..."
              maxLength={500}
              showCount
              required
            />
          </Form.Item>
          
          <div style={{ fontSize: 12, color: '#666', marginTop: 16 }}>
            <InfoCircleOutlined style={{ marginRight: 4 }} />
            Your rejection reason will be recorded and shared with the RM.
          </div>
        </div>
      </Modal>
      
      {/* Add Comment Modal */}
      <Modal
        title={
          <div style={{ color: PRIMARY_BLUE }}>
            <FormOutlined style={{ marginRight: 8 }} />
            Add Comment
          </div>
        }
        open={commentModalVisible}
        onCancel={() => {
          setCommentModalVisible(false);
          setNewComment("");
        }}
        footer={[
          <Button 
            key="cancel" 
            onClick={() => {
              setCommentModalVisible(false);
              setNewComment("");
            }}
          >
            Cancel
          </Button>,
          <Button 
            key="submit" 
            type="primary"
            onClick={handleAddComment}
            style={{ backgroundColor: PRIMARY_BLUE, borderColor: PRIMARY_BLUE }}
            disabled={!newComment.trim()}
          >
            Add Comment
          </Button>
        ]}
      >
        <div style={{ padding: '16px 0' }}>
          <Form.Item label="Your Comment">
            <TextArea
              rows={4}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Enter your comment here. This will be visible in the comment trail."
              maxLength={500}
              showCount
            />
          </Form.Item>
          
          <div style={{ fontSize: 12, color: '#666' }}>
            <InfoCircleOutlined style={{ marginRight: 4 }} />
            Comments added here will appear in the comment history with your name and timestamp.
          </div>
        </div>
      </Modal>
    </div>
  );
}