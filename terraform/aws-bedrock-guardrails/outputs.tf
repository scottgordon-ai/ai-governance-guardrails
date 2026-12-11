output "bedrock_workload_role_arn" {
  description = "Least-privilege IAM role ARN scoped strictly to approved Bedrock model ARNs and VPC endpoint."
  value       = aws_iam_role.bedrock_workload.arn
}

output "governance_kms_key_arn" {
  description = "Customer-managed KMS key ARN encrypting AI audit telemetry."
  value       = aws_kms_key.ai_governance.arn
}

output "audit_log_group_name" {
  description = "Encrypted CloudWatch log group for AI governance audit events."
  value       = aws_cloudwatch_log_group.bedrock_audit.name
}
