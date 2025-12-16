// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SoundPlatform {
    struct Song {
        uint256 id;
        address creator;
        string audioUrl;
        string coverUrl;
        string title;
        uint256 price;
        uint256 salesCount;
    }

    struct Comment {
        address commenter;
        string content;
        uint256 timestamp;
    }

    uint256 public songCounter;
    mapping(uint256 => Song) public songs;
    mapping(uint256 => address[]) private songOwners;
    mapping(uint256 => Comment[]) private songComments;

    event SongCreated(uint256 indexed songId, address indexed creator, string title);
    event SongPurchased(uint256 indexed songId, address indexed buyer);
    event CommentAdded(uint256 indexed songId, address indexed commenter);

    function createSong(
        string memory _audioUrl,
        string memory _coverUrl,
        string memory _title,
        uint256 _price
    ) external returns (uint256) {
        uint256 newSongId = songCounter;
        songCounter++;

        songs[newSongId] = Song({
            id: newSongId,
            creator: msg.sender,
            audioUrl: _audioUrl,
            coverUrl: _coverUrl,
            title: _title,
            price: _price,
            salesCount: 0
        });

        emit SongCreated(newSongId, msg.sender, _title);
        return newSongId;
    }

    function buySong(uint256 _songId) external payable {
        Song storage song = songs[_songId];
        require(msg.value == song.price, "Wrong price");
        require(msg.sender != song.creator, "Cannot buy own song");

        uint256 creatorAmount = (msg.value * 98) / 100;
        payable(song.creator).transfer(creatorAmount);

        songOwners[_songId].push(msg.sender);
        song.salesCount++;

        emit SongPurchased(_songId, msg.sender);
    }

    function addComment(uint256 _songId, string memory _content) external {
        require(hasUserPurchased(_songId, msg.sender), "Must purchase first");

        songComments[_songId].push(
            Comment({
                commenter: msg.sender,
                content: _content,
                timestamp: block.timestamp
            })
        );

        emit CommentAdded(_songId, msg.sender);
    }

    function getAllSongs() external view returns (Song[] memory) {
        Song[] memory allSongs = new Song[](songCounter);
        for (uint256 i = 0; i < songCounter; i++) {
            allSongs[i] = songs[i];
        }
        return allSongs;
    }

    function getSongComments(uint256 _songId) external view returns (Comment[] memory) {
        return songComments[_songId];
    }

    function hasUserPurchased(uint256 _songId, address _user) public view returns (bool) {
        if (songs[_songId].creator == _user) return true;

        address[] memory owners = songOwners[_songId];
        for (uint256 i = 0; i < owners.length; i++) {
            if (owners[i] == _user) return true;
        }
        return false;
    }
}


