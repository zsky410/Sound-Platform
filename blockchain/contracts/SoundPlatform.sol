// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SoundPlatform
 * @dev NFT-based music marketplace. Each song is an ERC721 NFT.
 * - Creator mints NFT when uploading a song
 * - Buyers receive a "license" (tracked in songOwners) to access the song
 * - NFT ownership represents the original creator's rights
 * - License types: NONE (demo only), PERSONAL (listen/download), COMMERCIAL (full rights)
 */
contract SoundPlatform is ERC721URIStorage, Ownable {
    // License types for song access
    enum LicenseType {
        NONE,       // 0 - Not purchased, can only listen demo (20s)
        PERSONAL,   // 1 - Purchased, can listen full and download
        COMMERCIAL  // 2 - Purchased, can listen, download, and use commercially
    }

    struct Song {
        uint256 id;
        address creator;
        string audioUrl;
        string coverUrl;
        string title;
        uint256 price;
        uint256 salesCount;
        bool isDeleted;
    }

    uint256 public songCounter;
    uint256 public constant DEMO_DURATION = 20; // Demo duration in seconds

    mapping(uint256 => Song) public songs;
    mapping(uint256 => address[]) private songOwners; // Buyers who have license
    mapping(uint256 => mapping(address => LicenseType)) public userLicenseType;

    event SongCreated(uint256 indexed songId, address indexed creator, string title, string tokenURI);
    event SongPurchased(uint256 indexed songId, address indexed buyer, uint256 price);
    event SongDeleted(uint256 indexed songId, address indexed creator);

    constructor() ERC721("RhythmoTune NFT", "RHYTHM") Ownable(msg.sender) {}

    /**
     * @dev Create a new song and mint NFT to creator
     * @param _audioUrl IPFS URL of audio file
     * @param _coverUrl IPFS URL of cover image
     * @param _title Song title
     * @param _price Price in wei
     * @param _tokenURI IPFS URL of NFT metadata JSON
     */
    function createSong(
        string memory _audioUrl,
        string memory _coverUrl,
        string memory _title,
        uint256 _price,
        string memory _tokenURI
    ) external returns (uint256) {
        uint256 newSongId = songCounter;
        songCounter++;

        // Store song data
        songs[newSongId] = Song({
            id: newSongId,
            creator: msg.sender,
            audioUrl: _audioUrl,
            coverUrl: _coverUrl,
            title: _title,
            price: _price,
            salesCount: 0,
            isDeleted: false
        });

        // Mint NFT to creator
        _mint(msg.sender, newSongId);
        _setTokenURI(newSongId, _tokenURI);

        emit SongCreated(newSongId, msg.sender, _title, _tokenURI);
        return newSongId;
    }

    /**
     * @dev Buy a song - transfers payment to creator and grants access
     * @param _songId ID of the song to purchase
     */
    function buySong(uint256 _songId) external payable {
        Song storage song = songs[_songId];
        require(!song.isDeleted, "Song has been deleted");
        require(msg.value == song.price, "Wrong price");
        require(msg.sender != song.creator, "Cannot buy own song");
        require(!_hasLicense(_songId, msg.sender), "Already purchased");

        // Transfer 100% to creator
        payable(song.creator).transfer(msg.value);

        // Grant license to buyer (Commercial license by default)
        songOwners[_songId].push(msg.sender);
        userLicenseType[_songId][msg.sender] = LicenseType.COMMERCIAL;
        song.salesCount++;

        emit SongPurchased(_songId, msg.sender, msg.value);
    }

    /**
     * @dev Delete a song (only creator, only if no sales)
     */
    function deleteSong(uint256 _songId) external {
        Song storage song = songs[_songId];
        require(song.creator == msg.sender, "Only creator can delete");
        require(!song.isDeleted, "Song already deleted");
        require(song.salesCount == 0, "Cannot delete song with sales");

        song.isDeleted = true;

        emit SongDeleted(_songId, msg.sender);
    }

    /**
     * @dev Get all songs
     */
    function getAllSongs() external view returns (Song[] memory) {
        Song[] memory allSongs = new Song[](songCounter);
        for (uint256 i = 0; i < songCounter; i++) {
            allSongs[i] = songs[i];
        }
        return allSongs;
    }

    /**
     * @dev Check if user has purchased (or is creator)
     */
    function hasUserPurchased(uint256 _songId, address _user) public view returns (bool) {
        if (songs[_songId].creator == _user) return true;
        return _hasLicense(_songId, _user);
    }

    /**
     * @dev Internal: check if user has license
     */
    function _hasLicense(uint256 _songId, address _user) internal view returns (bool) {
        address[] memory owners = songOwners[_songId];
        for (uint256 i = 0; i < owners.length; i++) {
            if (owners[i] == _user) return true;
        }
        return false;
    }

    /**
     * @dev Get NFT metadata URI
     */
    function getTokenURI(uint256 _tokenId) external view returns (string memory) {
        return tokenURI(_tokenId);
    }

    /**
     * @dev Get song creator (NFT owner)
     */
    function getSongCreator(uint256 _songId) external view returns (address) {
        return ownerOf(_songId);
    }

    /**
     * @dev Get all buyers of a song
     */
    function getSongBuyers(uint256 _songId) external view returns (address[] memory) {
        return songOwners[_songId];
    }

    /**
     * @dev Get user's license type for a song
     * @param _songId ID of the song
     * @param _user Address of the user
     * @return LicenseType (0=NONE, 1=PERSONAL, 2=COMMERCIAL)
     */
    function getUserLicenseType(uint256 _songId, address _user) public view returns (LicenseType) {
        // Creator has COMMERCIAL license by default
        if (songs[_songId].creator == _user) {
            return LicenseType.COMMERCIAL;
        }
        return userLicenseType[_songId][_user];
    }

    /**
     * @dev Get demo duration in seconds
     */
    function getDemoDuration() external pure returns (uint256) {
        return DEMO_DURATION;
    }

    /**
     * @dev Check if user can listen full song (not just demo)
     */
    function canListenFull(uint256 _songId, address _user) external view returns (bool) {
        return getUserLicenseType(_songId, _user) != LicenseType.NONE;
    }

    /**
     * @dev Check if user can download the song
     */
    function canDownload(uint256 _songId, address _user) external view returns (bool) {
        LicenseType license = getUserLicenseType(_songId, _user);
        return license == LicenseType.PERSONAL || license == LicenseType.COMMERCIAL;
    }

    /**
     * @dev Check if user can use the song commercially
     */
    function canCommercialUse(uint256 _songId, address _user) external view returns (bool) {
        return getUserLicenseType(_songId, _user) == LicenseType.COMMERCIAL;
    }
}
