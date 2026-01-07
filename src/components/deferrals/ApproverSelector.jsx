import React, { useState, useEffect } from "react";
import {
  Button,
  Select,
  Typography,
  Divider,
  Card,
  Row,
  Col,
  Tag,
  Alert,
  Tooltip,
  Space
} from "antd";
import { 
  PlusOutlined, 
  DeleteOutlined, 
  InfoCircleOutlined,
  ArrowDownOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  MailOutlined,
  LoadingOutlined
} from "@ant-design/icons";

const { Title, Text } = Typography;
const { Option } = Select;

// DEFERRAL MATRIX STRUCTURE WITH ACTUAL NAMES
const DEFERRAL_MATRIX = {
  // Primary documents below 75M
  "primary_below75": [
    "Eric Ouma (Head of Business Segment)",
    "Annastacia Muchau (Director of Business Unit)",
    "Cynthia Cherono (Head of Credit Operations)"
  ],
  
  // Primary documents above 75M
  "primary_above75": [
    "Eric Ouma (Head of Business Segment)",
    "Annastacia Muchau (Director of Business Unit)",
    "Cynthia Cherono (Head of Credit Operations)"
  ],
  
  // Secondary documents below 75M
  "secondary_below75": [
    "Eric Ouma (Head of Business Segment)",
    "Annastacia Muchau (Director of Business Unit)",
    "Cynthia Cherono (Head of Credit Operations)"
  ],
  
  // Secondary documents above 75M
  "secondary_above75": [
    "Eric Ouma (Head of Business Segment)",
    "Annastacia Muchau (Director of Business Unit)",
    "Cynthia Cherono (Head of Credit Operations)"
  ]
};

// Helper function to determine matrix type
const determineMatrixType = (loanAmount, selectedDocuments = []) => {
  if (!loanAmount || selectedDocuments.length === 0) return null;
  
  // Check document types
  const hasPrimaryDocuments = selectedDocuments.some(doc => doc.type === "Primary");
  const hasSecondaryDocuments = selectedDocuments.some(doc => doc.type === "Secondary");
  
  // Determine document category
  let documentCategory;
  if (hasPrimaryDocuments && hasSecondaryDocuments) {
    // Mixed documents - use Primary (stricter requirement)
    documentCategory = "primary";
  } else if (hasPrimaryDocuments) {
    documentCategory = "primary";
  } else if (hasSecondaryDocuments) {
    documentCategory = "secondary";
  } else {
    return null; // No valid documents
  }
  
  // Determine amount category
  const amountCategory = loanAmount === "below75" ? "below75" : "above75";
  
  return `${documentCategory}_${amountCategory}`;
};

// Get approvers for specific matrix type
const getApproversForMatrix = (matrixType) => {
  return DEFERRAL_MATRIX[matrixType] || [];
};

// Get matrix display name
const getMatrixDisplayName = (matrixType) => {
  const names = {
    "primary_below75": "Primary Documents (Below 75M)",
    "primary_above75": "Primary Documents (Above 75M)",
    "secondary_below75": "Secondary Documents (Below 75M)",
    "secondary_above75": "Secondary Documents (Above 75M)"
  };
  return names[matrixType] || "Unknown Matrix";
};

// Get matrix description
const getMatrixDescription = (matrixType) => {
  const descriptions = {
    "primary_below75": "For primary documents with loan amount below 75 million",
    "primary_above75": "For primary documents with loan amount above 75 million",
    "secondary_below75": "For secondary documents with loan amount below 75 million",
    "secondary_above75": "For secondary documents with loan amount above 75 million"
  };
  return descriptions[matrixType] || "";
};

// Helper to extract name from approver string
const extractName = (approverString) => {
  if (!approverString) return "";
  // Format: "Eric Ouma (Head of Business Segment)"
  // We want just "Eric Ouma"
  const match = approverString.match(/^([^(]+)/);
  return match ? match[0].trim() : approverString;
};

// Helper to extract role from approver string
const extractRole = (approverString) => {
  if (!approverString) return "";
  // Format: "Eric Ouma (Head of Business Segment)"
  // We want just "Head of Business Segment"
  const match = approverString.match(/\(([^)]+)\)/);
  return match ? match[1].trim() : "";
};

// Get options for each step (just the names)
const getStepOptions = (stepRequirement) => {
  if (!stepRequirement) return [];
  
  // Split by '/' to get alternative options
  return stepRequirement.split('/').map(opt => opt.trim());
};

export default function ApproverSelector({
  approvers,
  updateApprover,
  addApprover,
  removeApprover,
  onSubmitDeferral,
  isSubmitting,
  onCancel,
  loanAmount,
  selectedDocuments = [],
  isSendingEmail = false // Add this prop
}) {
  const [matrixType, setMatrixType] = useState(null);
  const [matrixApprovers, setMatrixApprovers] = useState([]);
  const [matrixStatus, setMatrixStatus] = useState({
    determined: false,
    message: "Select loan amount and documents to determine approver matrix"
  });

  // Determine matrix when loanAmount or selectedDocuments change
  useEffect(() => {
    const newMatrixType = determineMatrixType(loanAmount, selectedDocuments);
    
    if (newMatrixType) {
      setMatrixType(newMatrixType);
      const approversList = getApproversForMatrix(newMatrixType);
      setMatrixApprovers(approversList);
      
      setMatrixStatus({
        determined: true,
        message: `Applied: ${getMatrixDisplayName(newMatrixType)}`,
        description: getMatrixDescription(newMatrixType)
      });
      
      // Ensure we have enough approver slots
      if (approvers.length < approversList.length) {
        const diff = approversList.length - approvers.length;
        for (let i = 0; i < diff; i++) {
          addApprover();
        }
      }
    } else {
      setMatrixType(null);
      setMatrixApprovers([]);
      setMatrixStatus({
        determined: false,
        message: loanAmount 
          ? "Select at least one document to determine approver matrix"
          : "Select loan amount and documents to determine approver matrix"
      });
    }
  }, [loanAmount, selectedDocuments]);

  // Check if current selections match matrix requirements
  const validateApproverSelections = () => {
    if (!matrixType || matrixApprovers.length === 0) {
      return { valid: false, message: "Matrix not determined" };
    }
    
    const filledApprovers = approvers.filter(a => a !== "");
    
    // Check if we have the right number of approvers
    if (filledApprovers.length < matrixApprovers.length) {
      return { 
        valid: false, 
        message: `Need ${matrixApprovers.length - filledApprovers.length} more approver(s)` 
      };
    }
    
    // Check if selected approvers match the matrix order
    for (let i = 0; i < filledApprovers.length; i++) {
      if (i < matrixApprovers.length) {
        const expectedApprover = matrixApprovers[i];
        const selectedApprover = filledApprovers[i];
        
        // Check if selected approver matches the expected one
        // Since matrix approvers may have multiple options (separated by /), we check if any match
        const expectedOptions = getStepOptions(expectedApprover);
        if (!expectedOptions.some(opt => selectedApprover.includes(extractName(opt)))) {
          return { 
            valid: false, 
            message: `Step ${i + 1} should be: ${extractName(expectedOptions[0])}` 
          };
        }
      }
    }
    
    return { valid: true, message: "All approvers correctly selected" };
  };

  const validation = validateApproverSelections();
  const filledCount = approvers.filter(a => a !== "").length;
  const requiredCount = matrixApprovers.length;
  const canAddMore = approvers.length < matrixApprovers.length;

  // Get display name for approver (just the name)
  const getApproverDisplayName = (approverString) => {
    if (!approverString) return "";
    return extractName(approverString);
  };

  // Get full description for tooltip
  const getApproverTooltip = (approverString) => {
    if (!approverString) return "";
    const options = getStepOptions(approverString);
    if (options.length > 1) {
      const parts = options.map(opt => `• ${opt}`).join('\n');
      return `Options:\n${parts}`;
    }
    return approverString;
  };

  // Render options for select dropdown
  const renderStepOptions = (stepIndex) => {
    if (!matrixApprovers[stepIndex]) return [];
    
    const stepRequirement = matrixApprovers[stepIndex];
    const options = getStepOptions(stepRequirement);
    
    return options.map((option, optIndex) => {
      const name = extractName(option);
      const role = extractRole(option);
      
      return (
        <Option key={`${stepIndex}-${optIndex}`} value={name}>
          <div style={{ padding: "6px 0", fontSize: 13, lineHeight: 1.4 }}>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{name}</div>
            <div style={{ fontSize: 11, color: "#666" }}>
              {role}
            </div>
            {optIndex > 0 && (
              <Text type="secondary" style={{ fontSize: 10, display: "block", marginTop: 2 }}>
                (Alternative option)
              </Text>
            )}
          </div>
        </Option>
      );
    });
  };

  return (
    <div className="approver-selector-container" style={{ 
      display: "flex", 
      flexDirection: "column", 
      minHeight: "100%",
      width: "100%",
      maxWidth: "100%"
    }}>
      <Title level={4} style={{ color: "#2B1C67", marginBottom: 16, fontSize: "18px" }}>
        Approver Selection Matrix
      </Title>

      {/* Matrix Status Card */}
      <Card
        size="small"
        style={{
          marginBottom: 20,
          backgroundColor: matrixStatus.determined ? "#f6ffed" : "#fff7e6",
          borderColor: matrixStatus.determined ? "#b7eb8f" : "#ffe58f",
          borderLeft: `4px solid ${matrixStatus.determined ? "#52c41a" : "#faad14"}`,
          width: "100%"
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          {matrixStatus.determined ? (
            <CheckCircleOutlined style={{ color: "#52c41a", fontSize: 18, marginTop: 2 }} />
          ) : (
            <WarningOutlined style={{ color: "#faad14", fontSize: 18, marginTop: 2 }} />
          )}
          <div style={{ flex: 1 }}>
            <Text strong style={{ 
              color: matrixStatus.determined ? "#389e0d" : "#d48806",
              fontSize: "14px"
            }}>
              {matrixStatus.message}
            </Text>
            {matrixStatus.description && (
              <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>
                {matrixStatus.description}
              </div>
            )}
            {matrixType && (
              <div style={{ marginTop: 12 }}>
                <Row gutter={[8, 4]}>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Required Steps:</Text>
                    <Tag color="blue" style={{ marginLeft: 6, fontSize: 12, padding: "2px 8px" }}>
                      {requiredCount} levels
                    </Tag>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Completed:</Text>
                    <Tag 
                      color={filledCount >= requiredCount ? "success" : "warning"} 
                      style={{ marginLeft: 6, fontSize: 12, padding: "2px 8px" }}
                    >
                      {filledCount}/{requiredCount}
                    </Tag>
                  </Col>
                </Row>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Divider style={{ margin: "20px 0" }} />

      {/* Approver Selection Steps */}
      {matrixType ? (
        <>
          {/* Matrix Flow Visualization */}
          <div style={{ 
            marginBottom: 20, 
            padding: 16, 
            backgroundColor: "#fafafa", 
            borderRadius: 8,
            border: "1px solid #f0f0f0",
            width: "100%"
          }}>
            <Text strong style={{ fontSize: 13, color: "#666", marginBottom: 12, display: "block" }}>
              Required Approval Flow:
            </Text>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {matrixApprovers.map((approver, index) => {
                const isSelected = approvers[index] && approvers[index] !== "";
                const isCurrentStep = filledCount === index;
                const name = getApproverDisplayName(approver);
                const role = extractRole(approver);
                
                return (
                  <div key={index} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      backgroundColor: isSelected ? "#52c41a" : isCurrentStep ? "#1890ff" : "#d9d9d9",
                      color: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: "bold",
                      flexShrink: 0
                    }}>
                      {isSelected ? "✓" : index + 1}
                    </div>
                    <Tooltip title={getApproverTooltip(approver)} placement="right">
                      <div style={{
                        flex: 1,
                        padding: "10px 12px",
                        backgroundColor: isSelected ? "#f6ffed" : isCurrentStep ? "#e6f7ff" : "white",
                        border: `1px solid ${isSelected ? "#b7eb8f" : isCurrentStep ? "#91d5ff" : "#d9d9d9"}`,
                        borderRadius: 6,
                        fontSize: 13,
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center"
                      }}>
                        <div>
                          <Text style={{ 
                            color: isSelected ? "#389e0d" : isCurrentStep ? "#1890ff" : "#595959",
                            fontSize: "13px",
                            fontWeight: 500
                          }}>
                            {name}
                          </Text>
                          <div style={{ 
                            fontSize: 11, 
                            color: isSelected ? "#73d13d" : isCurrentStep ? "#40a9ff" : "#8c8c8c",
                            marginTop: 2
                          }}>
                            {role}
                          </div>
                        </div>
                      </div>
                    </Tooltip>
                    {index < matrixApprovers.length - 1 && (
                      <ArrowDownOutlined style={{ 
                        color: "#bfbfbf", 
                        fontSize: 14, 
                        flexShrink: 0,
                        margin: "0 8px"
                      }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Approver Selection Inputs */}
          {approvers.map((approver, index) => (
            <div key={index} style={{ marginBottom: 16, width: "100%" }}>
              <div style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center", 
                marginBottom: 8 
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Text strong style={{ fontSize: 14 }}>
                    Step {index + 1}:
                  </Text>
                  {matrixApprovers[index] && (
                    <Tooltip title={getApproverTooltip(matrixApprovers[index])}>
                      <InfoCircleOutlined style={{ color: "#1890ff", fontSize: 14 }} />
                    </Tooltip>
                  )}
                </div>
                {approvers.length > 1 && index >= requiredCount && (
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => removeApprover(index)}
                    style={{ 
                      padding: "4px 8px", 
                      fontSize: 12,
                      height: "auto",
                      color: "#ff4d4f"
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
              
              {matrixApprovers[index] ? (
                <Select
                  value={approver}
                  onChange={(value) => updateApprover(index, value)}
                  style={{ width: "100%", minWidth: "100%" }}
                  placeholder={`Select approver for Step ${index + 1}`}
                  size="middle"
                  status={index < filledCount ? "" : "warning"}
                  dropdownStyle={{ 
                    minWidth: "300px",
                    maxWidth: "350px"
                  }}
                  popupMatchSelectWidth={300}
                >
                  <Option value="">-- Select --</Option>
                  {renderStepOptions(index)}
                </Select>
              ) : (
                <Select
                  value={approver}
                  onChange={(value) => updateApprover(index, value)}
                  style={{ width: "100%" }}
                  placeholder="Additional approver (optional)"
                  size="middle"
                  dropdownStyle={{ 
                    minWidth: "300px",
                    maxWidth: "350px"
                  }}
                  popupMatchSelectWidth={300}
                >
                  <Option value="">-- Optional --</Option>
                  <Option value="Additional Approver 1">Additional Approver 1</Option>
                  <Option value="Additional Approver 2">Additional Approver 2</Option>
                </Select>
              )}
              
              {matrixApprovers[index] && index < matrixApprovers.length - 1 && (
                <div style={{ 
                  fontSize: 11, 
                  color: "#8c8c8c", 
                  marginTop: 6,
                  paddingLeft: 4,
                  fontStyle: "italic"
                }}>
                  Then: {getApproverDisplayName(matrixApprovers[index + 1])}
                </div>
              )}
            </div>
          ))}

          {/* Add More Steps Button */}
          {canAddMore && (
            <Button
              onClick={addApprover}
              style={{ 
                width: "100%", 
                marginBottom: 24,
                backgroundColor: "#1890ff",
                borderColor: "#1890ff",
                color: "white",
                fontWeight: "500",
                height: "40px",
                fontSize: "14px"
              }}
            >
              <PlusOutlined /> Add Required Step {approvers.length + 1}
            </Button>
          )}
        </>
      ) : (
        <div style={{ 
          textAlign: "center", 
          padding: "32px 16px", 
          color: "#bfbfbf",
          width: "100%",
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center"
        }}>
          <InfoCircleOutlined style={{ fontSize: 40, marginBottom: 16, color: "#d9d9d9" }} />
          <div style={{ fontSize: 15, marginBottom: 8 }}>Approver Matrix Pending</div>
          <Text type="secondary" style={{ fontSize: 13, textAlign: "center" }}>
            {matrixStatus.message}
          </Text>
        </div>
      )}

      <Divider style={{ margin: "24px 0" }} />

      {/* Email Sending Status - Show when email is being sent */}
      {isSendingEmail && (
        <div style={{
          marginBottom: 16,
          padding: "12px 16px",
          backgroundColor: "#e6f7ff",
          borderRadius: 8,
          border: `1px solid #91d5ff`,
          borderLeft: `4px solid #1890ff`
        }}>
          <Space align="center" size="middle" style={{ width: "100%" }}>
            <LoadingOutlined style={{ color: "#1890ff", fontSize: 16 }} />
            <div style={{ flex: 1 }}>
              <Text strong style={{ fontSize: 13, color: "#1890ff" }}>
                Sending Email Notification...
              </Text>
              <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                Sending email to first approver: {approvers.find(a => a !== "") || "Pending"}
              </div>
            </div>
          </Space>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ 
        display: "flex", 
        gap: 12, 
        marginBottom: 12,
        width: "100%",
        marginTop: "auto"
      }}>
        <Button
          type="default"
          size="large"
          onClick={onCancel}
          style={{
            flex: 1,
            fontWeight: "bold",
            backgroundColor: "#f5f5f5",
            borderColor: "#d9d9d9",
            color: "#595959",
            height: "44px",
            fontSize: "14px"
          }}
          disabled={isSubmitting || isSendingEmail}
        >
          Cancel
        </Button>
        
        <Button
          onClick={onSubmitDeferral}
          loading={isSubmitting}
          size="large"
          type="primary"
          style={{
            flex: 1,
            backgroundColor: validation.valid ? "#52c41a" : "#d9d9d9",
            borderColor: validation.valid ? "#52c41a" : "#d9d9d9",
            color: "white",
            fontWeight: "bold",
            height: "44px",
            fontSize: "14px"
          }}
          disabled={!validation.valid || isSubmitting || isSendingEmail}
          title={!validation.valid ? validation.message : "Submit deferral request"}
        >
          {isSubmitting ? "Submitting..." : "Submit Deferral"}
        </Button>
      </div>

      {/* Status Summary with Email Info */}
      <div style={{ 
        fontSize: 12, 
        textAlign: "center", 
        marginTop: 12,
        color: validation.valid ? "#389e0d" : "#d48806",
        width: "100%",
        padding: "8px 0"
      }}>
        {matrixType ? (
          <>
            <div style={{ 
              fontWeight: validation.valid ? "bold" : "normal",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6
            }}>
              {validation.valid ? (
                <CheckCircleOutlined style={{ fontSize: 14 }} />
              ) : (
                <WarningOutlined style={{ fontSize: 14 }} />
              )}
              {validation.message}
            </div>
            <div style={{ fontSize: 11, color: "#8c8c8c", marginTop: 4 }}>
              Matrix: {getMatrixDisplayName(matrixType)}
            </div>
            {/* Email notification info */}
            {validation.valid && approvers.find(a => a !== "") && (
              <div style={{ 
                fontSize: 11, 
                color: "#1890ff", 
                marginTop: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4
              }}>
                <MailOutlined style={{ fontSize: 10 }} />
                Email will be sent to: {approvers.find(a => a !== "")}
              </div>
            )}
          </>
        ) : (
          <Text type="secondary" style={{ fontSize: 11 }}>
            Complete loan amount and document selection first
          </Text>
        )}
      </div>

      {/* Inline styles for better sizing */}
      <style>
        {`
          .approver-selector-container .ant-select {
            font-size: 13px;
            width: 100% !important;
          }
          
          .approver-selector-container .ant-select-selector {
            width: 100% !important;
          }
          
          .approver-selector-container .ant-select-selection-placeholder {
            font-size: 13px;
          }
          
          .approver-selector-container .ant-select-item {
            min-height: 40px;
            padding: 6px 12px;
            font-size: 13px;
          }
          
          .approver-selector-container .ant-select-item-option-content {
            font-size: 13px;
            line-height: 1.4;
          }
          
          /* Ensure the component fills available space */
          .approver-selector-container {
            min-height: 600px;
          }
          
          /* Fix dropdown width */
          .approver-selector-container .ant-select-dropdown {
            min-width: 300px !important;
            max-width: 350px !important;
            width: 300px !important;
          }
          
          .approver-selector-container .ant-select-dropdown .ant-select-item {
            padding: 6px 12px;
          }
          
          /* Remove scrollbar for better appearance */
          .approver-selector-container .ant-select-dropdown .rc-virtual-list {
            max-height: 200px;
          }
        `}
      </style>
    </div>
  );
}
