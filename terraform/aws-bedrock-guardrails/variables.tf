variable "workload_name" {
  description = "Short identifier for the governed AI workload (e.g., treasury-rag)."
  type        = string
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
  default     = "prod"
}

variable "aws_region" {
  description = "AWS region hosting Amazon Bedrock endpoints."
  type        = string
  default     = "us-east-1"
}

variable "allowed_model_arns" {
  description = "Explicit list of approved Amazon Bedrock foundation model ARNs. Wildcards are prohibited."
  type        = list(string)

  validation {
    condition     = length(var.allowed_model_arns) > 0 && alltrue([for arn in var.allowed_model_arns : !endswith(arn, "*")])
    error_message = "allowed_model_arns must contain explicit Bedrock model ARNs without trailing wildcards."
  }
}

variable "bedrock_vpce_id" {
  description = "VPC Interface Endpoint ID (vpce-...) restricting Bedrock invocation to private network paths."
  type        = string

  validation {
    condition     = startswith(var.bedrock_vpce_id, "vpce-")
    error_message = "bedrock_vpce_id must be a valid VPC endpoint ID starting with 'vpce-'."
  }
}

variable "trusted_principal_arn" {
  description = "IAM role or OIDC principal permitted to assume the governed Bedrock workload role."
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention window in days for zero-PII AI audit telemetry."
  type        = number
  default     = 90
}
