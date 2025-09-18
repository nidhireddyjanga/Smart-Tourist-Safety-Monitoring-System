// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title DigitalTouristID
 * @dev Smart contract for managing Digital Tourist IDs on blockchain
 */
contract DigitalTouristID {
    
    // Owner of the contract
    address public owner;
    
    // Authorized issuers (airports, hotels, checkpoints, etc.)
    mapping(address => bool) public authorizedIssuers;
    
    // Tourist ID structure
    struct TouristID {
        string touristId;
        string digitalIdHash;
        string passportNumber;
        string nationality;
        uint256 validFrom;
        uint256 validUntil;
        uint256 issuedAt;
        address issuedBy;
        bool isActive;
        string ipfsHash; // For storing additional data on IPFS
    }
    
    // Mapping from tourist ID to TouristID struct
    mapping(string => TouristID) public touristIDs;
    
    // Mapping from passport number to tourist ID for quick lookup
    mapping(string => string) public passportToTouristId;
    
    // Mapping to track all tourist IDs for an issuer
    mapping(address => string[]) public issuerToTouristIds;
    
    // Array to store all tourist IDs
    string[] public allTouristIds;
    
    // Events
    event TouristIDCreated(
        string indexed touristId,
        string passportNumber,
        uint256 validFrom,
        uint256 validUntil,
        address indexed issuedBy
    );
    
    event TouristIDUpdated(
        string indexed touristId,
        string field,
        address indexed updatedBy
    );
    
    event TouristIDDeactivated(
        string indexed touristId,
        address indexed deactivatedBy,
        uint256 timestamp
    );
    
    event IssuerAdded(address indexed issuer, address indexed addedBy);
    event IssuerRemoved(address indexed issuer, address indexed removedBy);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedIssuers[msg.sender],
            "Not authorized to perform this action"
        );
        _;
    }
    
    modifier touristIdExists(string memory _touristId) {
        require(
            bytes(touristIDs[_touristId].touristId).length != 0,
            "Tourist ID does not exist"
        );
        _;
    }
    
    // Constructor
    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }
    
    /**
     * @dev Add an authorized issuer
     * @param _issuer Address to be authorized
     */
    function addAuthorizedIssuer(address _issuer) external onlyOwner {
        require(!authorizedIssuers[_issuer], "Issuer already authorized");
        authorizedIssuers[_issuer] = true;
        emit IssuerAdded(_issuer, msg.sender);
    }
    
    /**
     * @dev Remove an authorized issuer
     * @param _issuer Address to be removed
     */
    function removeAuthorizedIssuer(address _issuer) external onlyOwner {
        require(authorizedIssuers[_issuer], "Issuer not authorized");
        authorizedIssuers[_issuer] = false;
        emit IssuerRemoved(_issuer, msg.sender);
    }
    
    /**
     * @dev Create a new Digital Tourist ID
     * @param _touristId Unique tourist ID
     * @param _digitalIdHash Hash of the digital ID
     * @param _passportNumber Passport number of the tourist
     * @param _nationality Nationality of the tourist
     * @param _validFrom Validity start timestamp
     * @param _validUntil Validity end timestamp
     * @param _ipfsHash IPFS hash for additional data
     */
    function createTouristID(
        string memory _touristId,
        string memory _digitalIdHash,
        string memory _passportNumber,
        string memory _nationality,
        uint256 _validFrom,
        uint256 _validUntil,
        string memory _ipfsHash
    ) external onlyAuthorized {
        // Validate inputs
        require(bytes(_touristId).length > 0, "Tourist ID cannot be empty");
        require(bytes(_digitalIdHash).length > 0, "Digital ID hash cannot be empty");
        require(bytes(_passportNumber).length > 0, "Passport number cannot be empty");
        require(_validFrom < _validUntil, "Invalid validity period");
        require(_validFrom >= block.timestamp, "Validity cannot start in the past");
        
        // Check if tourist ID already exists
        require(
            bytes(touristIDs[_touristId].touristId).length == 0,
            "Tourist ID already exists"
        );
        
        // Check if passport already has an active ID
        string memory existingId = passportToTouristId[_passportNumber];
        if (bytes(existingId).length > 0) {
            require(
                !touristIDs[existingId].isActive || 
                touristIDs[existingId].validUntil < block.timestamp,
                "Passport already has an active tourist ID"
            );
        }
        
        // Create new tourist ID
        TouristID memory newTouristID = TouristID({
            touristId: _touristId,
            digitalIdHash: _digitalIdHash,
            passportNumber: _passportNumber,
            nationality: _nationality,
            validFrom: _validFrom,
            validUntil: _validUntil,
            issuedAt: block.timestamp,
            issuedBy: msg.sender,
            isActive: true,
            ipfsHash: _ipfsHash
        });
        
        // Store the tourist ID
        touristIDs[_touristId] = newTouristID;
        passportToTouristId[_passportNumber] = _touristId;
        issuerToTouristIds[msg.sender].push(_touristId);
        allTouristIds.push(_touristId);
        
        // Emit event
        emit TouristIDCreated(
            _touristId,
            _passportNumber,
            _validFrom,
            _validUntil,
            msg.sender
        );
    }
    
    /**
     * @dev Update IPFS hash for a tourist ID
     * @param _touristId Tourist ID to update
     * @param _newIpfsHash New IPFS hash
     */
    function updateIpfsHash(
        string memory _touristId,
        string memory _newIpfsHash
    ) external onlyAuthorized touristIdExists(_touristId) {
        touristIDs[_touristId].ipfsHash = _newIpfsHash;
        emit TouristIDUpdated(_touristId, "ipfsHash", msg.sender);
    }
    
    /**
     * @dev Deactivate a tourist ID
     * @param _touristId Tourist ID to deactivate
     */
    function deactivateTouristID(
        string memory _touristId
    ) external onlyAuthorized touristIdExists(_touristId) {
        require(touristIDs[_touristId].isActive, "Tourist ID already inactive");
        
        touristIDs[_touristId].isActive = false;
        emit TouristIDDeactivated(_touristId, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Verify if a tourist ID is valid
     * @param _touristId Tourist ID to verify
     * @return bool indicating if the ID is valid
     */
    function verifyTouristID(string memory _touristId) 
        external 
        view 
        returns (bool) 
    {
        if (bytes(touristIDs[_touristId].touristId).length == 0) {
            return false;
        }
        
        TouristID memory id = touristIDs[_touristId];
        return (
            id.isActive &&
            block.timestamp >= id.validFrom &&
            block.timestamp <= id.validUntil
        );
    }
    
    /**
     * @dev Get tourist ID details
     * @param _touristId Tourist ID to query
     * @return TouristID struct
     */
    function getTouristID(string memory _touristId) 
        external 
        view 
        touristIdExists(_touristId)
        returns (
            string memory digitalIdHash,
            string memory passportNumber,
            string memory nationality,
            uint256 validFrom,
            uint256 validUntil,
            uint256 issuedAt,
            address issuedBy,
            bool isActive,
            string memory ipfsHash
        ) 
    {
        TouristID memory id = touristIDs[_touristId];
        return (
            id.digitalIdHash,
            id.passportNumber,
            id.nationality,
            id.validFrom,
            id.validUntil,
            id.issuedAt,
            id.issuedBy,
            id.isActive,
            id.ipfsHash
        );
    }
    
    /**
     * @dev Get tourist ID by passport number
     * @param _passportNumber Passport number to query
     * @return string Tourist ID
     */
    function getTouristIdByPassport(string memory _passportNumber) 
        external 
        view 
        returns (string memory) 
    {
        return passportToTouristId[_passportNumber];
    }
    
    /**
     * @dev Get all tourist IDs issued by an issuer
     * @param _issuer Issuer address
     * @return string[] Array of tourist IDs
     */
    function getTouristIdsByIssuer(address _issuer) 
        external 
        view 
        returns (string[] memory) 
    {
        return issuerToTouristIds[_issuer];
    }
    
    /**
     * @dev Get total number of tourist IDs
     * @return uint256 Total count
     */
    function getTotalTouristIds() external view returns (uint256) {
        return allTouristIds.length;
    }
    
    /**
     * @dev Batch verification of tourist IDs
     * @param _touristIds Array of tourist IDs to verify
     * @return bool[] Array of verification results
     */
    function batchVerifyTouristIds(string[] memory _touristIds) 
        external 
        view 
        returns (bool[] memory) 
    {
        bool[] memory results = new bool[](_touristIds.length);
        
        for (uint256 i = 0; i < _touristIds.length; i++) {
            if (bytes(touristIDs[_touristIds[i]].touristId).length == 0) {
                results[i] = false;
            } else {
                TouristID memory id = touristIDs[_touristIds[i]];
                results[i] = (
                    id.isActive &&
                    block.timestamp >= id.validFrom &&
                    block.timestamp <= id.validUntil
                );
            }
        }
        
        return results;
    }
    
    /**
     * @dev Transfer ownership of the contract
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Invalid new owner address");
        owner = _newOwner;
        authorizedIssuers[_newOwner] = true;
    }
    
    /**
     * @dev Check if an address is an authorized issuer
     * @param _address Address to check
     * @return bool indicating if authorized
     */
    function isAuthorizedIssuer(address _address) external view returns (bool) {
        return authorizedIssuers[_address];
    }
}
