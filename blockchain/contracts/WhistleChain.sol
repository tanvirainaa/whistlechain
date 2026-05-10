// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title  WhistleChain
 * @notice Immutable, append-only whistleblower complaint registry.
 *         Stores SHA-256 hashes and IPFS CIDs on-chain.
 *         Raw complaint text is AES-256 encrypted off-chain (on IPFS).
 *         The contract never sees plaintext.
 */
contract WhistleChain is Ownable {

    // ─────────────────────────────────────────
    // ENUMS
    // ─────────────────────────────────────────

    enum Status {
        Pending,        // 0
        Investigating,  // 1
        Resolved,       // 2
        Rejected        // 3
    }

    // ─────────────────────────────────────────
    // STRUCTS
    // ─────────────────────────────────────────

    struct Complaint {
        uint256 id;
        string  ipfsCID;
        bytes32 sha256Hash;
        string  category;
        uint256 timestamp;
        address submitter;
        Status  status;
        uint256 statusUpdatedAt;
    }

    struct StatusUpdate {
        uint256 complaintId;
        Status  newStatus;
        address updatedBy;
        uint256 timestamp;
        string  note;
    }

    // ─────────────────────────────────────────
    // STORAGE
    // ─────────────────────────────────────────

    mapping(uint256 => Complaint)      public complaints;
    mapping(uint256 => StatusUpdate[]) public statusHistory;
    mapping(address => bool)           public auditors;

    uint256   public complaintCount;
    uint256[] private _allComplaintIds;

    // ─────────────────────────────────────────
    // EVENTS
    // ─────────────────────────────────────────

    event ComplaintSubmitted(
        uint256 indexed id,
        address indexed submitter,
        string          category,
        uint256         timestamp
    );

    event StatusUpdated(
        uint256 indexed id,
        Status          newStatus,
        address indexed updatedBy,
        uint256         timestamp
    );

    event AuditorAdded(address indexed account);
    event AuditorRemoved(address indexed account);

    // ─────────────────────────────────────────
    // CUSTOM ERRORS
    // ─────────────────────────────────────────

    error NotAuditor(address caller);
    error InvalidComplaint(uint256 id);
    error EmptyCID();
    error EmptyCategory();
    error ZeroHash();
    error AlreadyAuditor(address account);
    error NotAnAuditor(address account);
    error EmptyBatch();

    // ─────────────────────────────────────────
    // MODIFIERS
    // ─────────────────────────────────────────

    modifier onlyAuditor() {
        if (!auditors[msg.sender]) revert NotAuditor(msg.sender);
        _;
    }

    modifier onlyValidComplaint(uint256 id) {
        if (id == 0 || id > complaintCount) revert InvalidComplaint(id);
        _;
    }

    // ─────────────────────────────────────────
    // CONSTRUCTOR
    // ─────────────────────────────────────────

    constructor(address initialOwner) Ownable(initialOwner) {}

    // ─────────────────────────────────────────
    // SUBMISSION
    // ─────────────────────────────────────────

    function submitComplaint(
        string calldata ipfsCID,
        bytes32         sha256Hash,
        string calldata category
    )
        external
        returns (uint256 id)
    {
        if (bytes(ipfsCID).length  == 0) revert EmptyCID();
        if (bytes(category).length == 0) revert EmptyCategory();
        if (sha256Hash             == bytes32(0)) revert ZeroHash();

        complaintCount++;
        id = complaintCount;

        complaints[id] = Complaint({
            id:              id,
            ipfsCID:         ipfsCID,
            sha256Hash:      sha256Hash,
            category:        category,
            timestamp:       block.timestamp,
            submitter:       msg.sender,
            status:          Status.Pending,
            statusUpdatedAt: block.timestamp
        });

        _allComplaintIds.push(id);

        emit ComplaintSubmitted(id, msg.sender, category, block.timestamp);
    }

    // ─────────────────────────────────────────
    // STATUS MANAGEMENT — auditors only
    // ─────────────────────────────────────────

    function updateStatus(
        uint256         id,
        Status          newStatus,
        string calldata note
    )
        external
        onlyAuditor
        onlyValidComplaint(id)
    {
        complaints[id].status          = newStatus;
        complaints[id].statusUpdatedAt = block.timestamp;

        statusHistory[id].push(StatusUpdate({
            complaintId: id,
            newStatus:   newStatus,
            updatedBy:   msg.sender,
            timestamp:   block.timestamp,
            note:        note
        }));

        emit StatusUpdated(id, newStatus, msg.sender, block.timestamp);
    }

    function updateStatusBatch(
        uint256[] calldata ids,
        Status             newStatus,
        string calldata    note
    )
        external
        onlyAuditor
    {
        if (ids.length == 0) revert EmptyBatch();

        for (uint256 i = 0; i < ids.length; i++) {
            uint256 id = ids[i];
            if (id == 0 || id > complaintCount) revert InvalidComplaint(id);

            complaints[id].status          = newStatus;
            complaints[id].statusUpdatedAt = block.timestamp;

            statusHistory[id].push(StatusUpdate({
                complaintId: id,
                newStatus:   newStatus,
                updatedBy:   msg.sender,
                timestamp:   block.timestamp,
                note:        note
            }));

            emit StatusUpdated(id, newStatus, msg.sender, block.timestamp);
        }
    }

    // ─────────────────────────────────────────
    // AUDITOR MANAGEMENT — owner only
    // ─────────────────────────────────────────

    function addAuditor(address account) external onlyOwner {
        if (auditors[account]) revert AlreadyAuditor(account);
        auditors[account] = true;
        emit AuditorAdded(account);
    }

    function removeAuditor(address account) external onlyOwner {
        if (!auditors[account]) revert NotAnAuditor(account);
        auditors[account] = false;
        emit AuditorRemoved(account);
    }

    function isAuditor(address account) external view returns (bool) {
        return auditors[account];
    }

    // ─────────────────────────────────────────
    // READ FUNCTIONS
    // ─────────────────────────────────────────

    function getComplaint(uint256 id)
        external
        view
        onlyValidComplaint(id)
        returns (Complaint memory)
    {
        return complaints[id];
    }

    function getAllComplaintIds() external view returns (uint256[] memory) {
        return _allComplaintIds;
    }

    function getStatusHistory(uint256 id)
        external
        view
        onlyValidComplaint(id)
        returns (StatusUpdate[] memory)
    {
        return statusHistory[id];
    }

    function verifyIntegrity(uint256 id, bytes32 currentHash)
        external
        view
        onlyValidComplaint(id)
        returns (bool)
    {
        return complaints[id].sha256Hash == currentHash;
    }

    function getComplaintsByStatus(Status s)
        external
        view
        returns (uint256[] memory)
    {
        uint256 count = 0;
        for (uint256 i = 0; i < _allComplaintIds.length; i++) {
            if (complaints[_allComplaintIds[i]].status == s) count++;
        }
        uint256[] memory result = new uint256[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < _allComplaintIds.length; i++) {
            uint256 cid = _allComplaintIds[i];
            if (complaints[cid].status == s) result[idx++] = cid;
        }
        return result;
    }

    function getStatusHistoryLength(uint256 id)
        external
        view
        onlyValidComplaint(id)
        returns (uint256)
    {
        return statusHistory[id].length;
    }
}
