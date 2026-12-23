'use strict';
const { ES_UUID_SUFFIX, getEsContext } = require('./ElasticsearchPreparation');
const createHttpError = require('http-errors');

class RestoreMetadataList {
    constructor() {
        this.restoreMetadataList = [];
    }

    // create new record
    async createRestoreRecord(metadata) {
        this.restoreMetadataList.push(metadata);
        let restoreJobId = await exports.createOrUpdateRestoreJobEs(metadata);
        return restoreJobId;
    }

    async _findOrFetchRestoreMetadata(restoreJobId) {
        let restoreMetadata = this.restoreMetadataList.find(d => d.restoreJobId == restoreJobId);
        if (!restoreMetadata) {
            const query = {
                query: {
                    term: { 'restoreJobId.keyword': restoreJobId }
                }
            };
            restoreMetadata = await exports.getRestoreMetadataEs(query);
            if (restoreMetadata) {
                this.restoreMetadataList.push(restoreMetadata);
            }
        }
        return restoreMetadata || undefined;
    }

    async _updateRestoreFields(restoreJobId, fields) {
        const restoreMetadata = await this._findOrFetchRestoreMetadata(restoreJobId);
        if (!restoreMetadata) {
            console.warn(`Restore metadata not found for restoreJobId ${restoreJobId}`);
            return;
        }
        Object.assign(restoreMetadata, fields);
        await exports.createOrUpdateRestoreJobEs(restoreMetadata);
    }

    //update existing record in cache, if not exists: get from ES for given restore-job-id: update and create
    async updateRestoreRecord(metadata) {
        return this._updateRestoreFields(metadata.restoreJobId, metadata);
    }

    async updateCurrentRestoreStep(restoreJobId, value) {
        return this._updateRestoreFields(restoreJobId, { currentRestoreStep: value });
    }

    async updateEndTime(restoreJobId, value) {
        return this._updateRestoreFields(restoreJobId, { endTime: value });
    }

    async updateDeviceRestoreStatus(restoreJobId, value) {
        return this._updateRestoreFields(restoreJobId, { deviceRestoreStatus: value });
    }

    async updateErrorMessage(restoreJobId, value) {
        return this._updateRestoreFields(restoreJobId, { errorMessage: value });
    }

    async updateDeviceConnectionStatus(restoreJobId, value) {
        return this._updateRestoreFields(restoreJobId, { deviceConnectionStatus: value });
    }

    async getActiveRestoreMetadataOfDevice(mountName) {
        let restoreMetadata = this.restoreMetadataList.filter(
            d => (d.mountName == mountName && d.currentRestoreStep != "COMPLETED" && d.deviceRestoreStatus != "FAILED")
        );
        if (!restoreMetadata || restoreMetadata.length === 0) {
            const query = {
                query: {
                    bool: {
                        filter: [{ term: { 'mountName.keyword': mountName } }, { term: { 'deviceRestoreStatus.keyword': 'ONGOING' } }]
                    }
                }
            };
            restoreMetadata = await exports.getRestoreMetadataEs(query);
            if (restoreMetadata) {
                if (Array.isArray(restoreMetadata) && restoreMetadata.length > 0) {
                    this.restoreMetadataList.push(...restoreMetadata);
                } else if (typeof restoreMetadata === 'object') {
                    this.restoreMetadataList.push(restoreMetadata);
                }
            }
        }
        if (Array.isArray(restoreMetadata)) {
            return restoreMetadata.length > 0 ? restoreMetadata : undefined;
        }
        return restoreMetadata || undefined;
    }

    async getRestoreMetadataOfJobId(restoreJobId) {
        return this._findOrFetchRestoreMetadata(restoreJobId);
    }

    removeDeviceMetadataFromList(restoreJobId) {
        if (this.restoreMetadataList.length > 0) {
            let index = this.restoreMetadataList.findIndex(d => (d.restoreJobId == restoreJobId));
            if (index > -1) {
                this.restoreMetadataList.splice(index, 1);
            }
        }
    }
}

module.exports = new RestoreMetadataList();

exports.getRestoreMetadataEs = async function (queryString) {
  const { client, indexAlias } = await getEsContext(ES_UUID_SUFFIX.RESTORE);
  let result = await client.search({
    index: indexAlias,
    //filter_path: "took,hits.hits",
    body: queryString
  });
  return result.body.hits.hits[0]?._source || null;
}

// create or update new restore job in ES at index = restore-nes-metadata | _id = restore_job_id
exports.createOrUpdateRestoreJobEs = async function (body) {
  try {
    const { client, indexAlias } = await getEsContext(ES_UUID_SUFFIX.RESTORE);
    const result = await client.index({
      index: indexAlias,
      id: body.restoreJobId,
      refresh: 'wait_for',
      body: body
    });
    return (result.body ?? result)._id;
  } catch (error) {
    console.log(error);
    throw new createHttpError(500, "Error in updating Restore data into ES");
  }
}