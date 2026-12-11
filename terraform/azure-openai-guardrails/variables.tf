variable "workload_name" {
  description = "Short identifier for the Azure OpenAI governed workload."
  type        = string
}

variable "resource_group_name" {
  description = "Target Azure Resource Group name."
  type        = string
}

variable "location" {
  description = "Azure region (e.g., eastus2)."
  type        = string
  default     = "eastus2"
}

variable "private_endpoint_subnet_id" {
  description = "Subnet ID hosting the Azure Private Endpoint for Azure OpenAI."
  type        = string
}

variable "workload_principal_object_id" {
  description = "Entra ID Managed Identity Object ID granted least-privilege OpenAI inference access."
  type        = string
}
