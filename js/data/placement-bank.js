// Draft 9: adaptive placement questions, written in our own words to match certification objectives
// from easy to hard. Level = the career stage the knowledge belongs to:
// 0 Help Desk (A+ / ITIL), 1 Systems Administrator (Network+ / Linux), 2 Network (CCNA),
// 3 Security Analyst (Security+), 4 Cloud Administrator (AZ-104), 5 Cloud Security (AZ-500 / SC-200).
// The correct answer is first here; the placement page shuffles the options.
(function (HTC) {
  "use strict";
  const Q = (level, cert, q, right, wrong) => ({ level, cert, q, a: [right].concat(wrong) });
  HTC.data.placementBank = [
    Q(0, "A+", "A PC shows the address 169.254.10.4. What's the most likely cause?", "It didn't get an address from DHCP", ["DNS is down", "It has a static address", "The firewall is on"]),
    Q(0, "A+", "Which port does HTTPS use by default?", "443", ["80", "22", "3389"]),
    Q(0, "A+", "A user knows their password but typed it wrong too many times. After verifying them you…", "Unlock the account", ["Reset the password", "Delete the account", "Reset their MFA"]),
    Q(0, "A+", "Which RAID level mirrors two drives?", "RAID 1", ["RAID 0", "RAID 5", "RAID 6"]),
    Q(0, "ITIL 4", "In ITIL 4, an unplanned interruption to a service is…", "An incident", ["A problem", "A service request", "A change"]),
    Q(0, "A+", "Which Windows command applies Group Policy now?", "gpupdate /force", ["gpresult /r", "sfc /scannow", "ipconfig /renew"]),
    Q(0, "A+", "Malware that encrypts files and demands payment is…", "Ransomware", ["Spyware", "Adware", "A keylogger"]),

    Q(1, "Network+", "Which OSI layer do switches mainly work at?", "Layer 2 (data link)", ["Layer 1 (physical)", "Layer 3 (network)", "Layer 7 (application)"]),
    Q(1, "Network+", "Which protocol resolves an IP address to a MAC address on a local network?", "ARP", ["DNS", "DHCP", "ICMP"]),
    Q(1, "Network+", "How many usable hosts are in a /27 subnet?", "30", ["32", "62", "14"]),
    Q(1, "Linux", "Which Linux command shows the permissions and owners of files?", "ls -l", ["pwd", "cat", "whoami"]),
    Q(1, "Linux", "chmod 750 script.sh gives the group which permissions?", "Read and execute", ["Read, write and execute", "Read only", "None"]),
    Q(1, "Network+", "Which DNS record type points a domain to its mail server?", "MX", ["A", "CNAME", "PTR"]),
    Q(1, "Windows Server", "Which Active Directory feature applies settings to many computers at once?", "Group Policy", ["DNS forwarders", "DHCP scopes", "Print Management"]),

    Q(2, "CCNA", "Which command shows each router interface's address and up/down status in one line each?", "show ip interface brief", ["show running-config", "show version", "show vlan brief"]),
    Q(2, "CCNA", "A switch port connecting to another switch that carries several VLANs should be…", "A trunk (802.1Q)", ["An access port", "Shut down", "In VLAN 1 only"]),
    Q(2, "CCNA", "What is the administrative distance of a static route by default?", "1", ["0", "90", "110"]),
    Q(2, "CCNA", "OSPF chooses the best path using…", "Cost, based on bandwidth", ["Hop count", "Delay only", "The lowest IP address"]),
    Q(2, "CCNA", "Which subnet mask is a /26?", "255.255.255.192", ["255.255.255.128", "255.255.255.224", "255.255.255.240"]),
    Q(2, "CCNA", "Router on a stick needs which command on each subinterface?", "encapsulation dot1Q VLAN-ID", ["switchport mode trunk", "ip helper-address", "spanning-tree portfast"]),

    Q(3, "Security+", "A lot of failed logins for many different accounts from one IP, each tried once, is…", "Password spraying", ["Brute force against one account", "Phishing", "A replay attack"]),
    Q(3, "Security+", "Which control type is an audit log review?", "Detective", ["Preventive", "Corrective", "Deterrent"]),
    Q(3, "Security+", "Hashing a file lets you prove…", "Integrity: it hasn't changed", ["Confidentiality", "Availability", "Non-repudiation on its own"]),
    Q(3, "Security+", "Which is asymmetric encryption?", "RSA", ["AES", "3DES", "ChaCha20"]),
    Q(3, "Security+", "A vulnerability scan reports a missing patch that isn't really missing. That's a…", "False positive", ["False negative", "True positive", "Zero-day"]),
    Q(3, "Security+", "What's the first phase of incident response?", "Preparation", ["Containment", "Eradication", "Lessons learned"]),

    Q(4, "AZ-104", "Which Azure feature grants a user only the permissions they need on a resource group?", "Role-based access control (RBAC)", ["A network security group", "A storage account key", "A public IP"]),
    Q(4, "AZ-104", "Which resource filters inbound and outbound traffic to a subnet or NIC in Azure?", "Network security group (NSG)", ["Azure DNS", "Load balancer", "Route table"]),
    Q(4, "AZ-104", "Which storage redundancy keeps copies in a secondary region?", "Geo-redundant storage (GRS)", ["Locally redundant storage (LRS)", "Zone-redundant storage (ZRS) only", "Premium SSD"]),
    Q(4, "AZ-104", "Two VNets need private traffic between them with low latency. Use…", "VNet peering", ["A public load balancer", "Azure Front Door", "An NSG"]),
    Q(4, "AZ-104", "Which Azure tool enforces rules like 'only these VM sizes' across subscriptions?", "Azure Policy", ["Azure Advisor", "Cost Management", "Azure Monitor"]),
    Q(4, "AZ-104", "To stop a resource group from being deleted by mistake, add…", "A delete (CanNotDelete) lock", ["A tag", "An NSG rule", "A budget alert"]),

    Q(5, "AZ-500", "Apps in Azure should reach Key Vault without storing secrets in code. Use…", "A managed identity", ["A shared account password", "A connection string in app settings", "An access key in the repo"]),
    Q(5, "SC-200", "Which Microsoft tool is the cloud SIEM and SOAR?", "Microsoft Sentinel", ["Microsoft Purview", "Azure Advisor", "Defender for Endpoint only"]),
    Q(5, "AZ-500", "Requiring MFA only for risky sign-ins or admin roles is done with…", "Conditional Access policies", ["Security defaults only", "NSGs", "Azure Policy"]),
    Q(5, "AZ-500", "Just-in-time admin access that's time-limited and needs approval is…", "Privileged Identity Management (PIM)", ["Azure Bastion", "Defender for Cloud secure score", "Key Vault soft delete"]),
    Q(5, "AZ-500", "Reaching VMs over RDP/SSH without public IPs on them, from the portal, uses…", "Azure Bastion", ["A public load balancer", "VNet peering", "An application gateway"]),
    Q(5, "SC-200", "In Microsoft Sentinel, rules that turn log matches into incidents are…", "Analytics rules", ["Workbooks", "Data connectors", "Watchlists"]),
  ];
  HTC.data.placementLevels = ["Help Desk (A+, ITIL)", "Systems Administrator (Network+, Linux)", "Network Technician (CCNA)", "Security Analyst (Security+)", "Cloud Administrator (AZ-104)", "Cloud Security (AZ-500, SC-200)"];
})(window.HTC);
